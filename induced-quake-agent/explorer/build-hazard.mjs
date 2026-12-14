// Turn the GEM Global Seismic Hazard Map into map overlay images for the explorer.
//
// Source: Johnson K, Bayliss K, Villani M, Brooks C, Styron R, Simionato M, Chen Y, Rood A, Pagani M (2026).
// Global Earthquake Model (GEM) Seismic Hazard Map (version 2026.1). Zenodo. https://doi.org/10.5281/zenodo.8409646
// Licence: CC BY-NC-SA 4.0 (non-commercial, share-alike: these derived images carry the same licence).
//
// It's a PSHA map: peak ground acceleration (PGA, in g) on rock with a 10% chance of being exceeded in 50 years
// (~475-year return period), given as ~14 million points about 6 km apart. It's compiled from national and regional
// models built to represent natural earthquakes.
//
// Usage: node explorer/build-hazard.mjs [path/to/gem_gshm_v2026.1.gpkg]   (Node 22.5+ for node:sqlite)
// Only the zip is kept; unzip it first:  cd data/hazard/gem_v2026_1 && unzip gshm_v2026_1_vector.zip
// Writes explorer/data/hazard_world.png (0.2°), one hazard_<region>.png per region (0.05°), and hazard.json.
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.argv[2] ?? path.join(HERE, "..", "data", "hazard", "gem_v2026_1", "gshm_v2026_1_vector", "gem_gshm_v2026.1.gpkg");
const OUT = path.join(HERE, "data");

// GEM's own class breaks (g), from the .cpt style file shipped with the map. Below 0.01 g stays transparent.
// Colours: one warm sequential ramp (light = low, dark = high) to suit the explorer's plain theme.
const CLASSES = [
  [0.01, "#fff3c4"], [0.02, "#fde39a"], [0.03, "#fbcf74"], [0.05, "#f7b456"], [0.08, "#f09443"],
  [0.13, "#e47236"], [0.2, "#d1532c"], [0.35, "#b53a24"], [0.55, "#8f281d"], [0.9, "#661b16"],
];
const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const PAL = CLASSES.map(([, c]) => hex(c));
const classOf = (v) => { let k = -1; for (let n = 0; n < CLASSES.length; n++) if (v >= CLASSES[n][0]) k = n; return k; };

// ---- output grids: the world plus each region box with 60% padding (so the overlay covers the grey border) ----
const grids = [{ name: "world", minLon: -180, maxLon: 180, minLat: -84, maxLat: 86, step: 0.2 }];
for (const key of ["oklahoma_wide", "permian", "groningen_wide", "koyna_wide"]) {
  const b = JSON.parse(fs.readFileSync(path.join(OUT, `${key}.json`), "utf8")).bbox;
  const px = (b.maxLon - b.minLon) * 0.6, py = (b.maxLat - b.minLat) * 0.6, r = (x) => Math.round(x * 20) / 20;
  grids.push({ name: key, bbox: b, minLon: r(b.minLon - px), maxLon: r(b.maxLon + px), minLat: r(b.minLat - py), maxLat: r(b.maxLat + py), step: 0.05 });
}
for (const g of grids) {
  g.w = Math.round((g.maxLon - g.minLon) / g.step) + 1; g.h = Math.round((g.maxLat - g.minLat) / g.step) + 1;
  g.sum = new Float64Array(g.w * g.h); g.n = new Uint32Array(g.w * g.h);
}

// ---- one pass over the points: average every point into the cell it falls in ----
const db = new DatabaseSync(SRC, { readOnly: true });
let count = 0;
for (const { lon, lat, pga } of db.prepare("SELECT lon, lat, pga FROM v2026").iterate()) {
  count++;
  for (const g of grids) {
    const x = Math.round((lon - g.minLon) / g.step), y = Math.round((g.maxLat - lat) / g.step);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue;
    g.sum[y * g.w + x] += pga; g.n[y * g.w + x]++;
  }
}
db.close();
console.log(`read ${count.toLocaleString()} points`);

// Points are ~6 km apart, so fine cells can fall between them: fill an empty cell from its filled neighbours.
function fillGaps(g, passes) {
  let v = Float64Array.from(g.sum, (s, i) => (g.n[i] ? s / g.n[i] : NaN));
  for (let p = 0; p < passes; p++) {
    const nv = v.slice();
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (!Number.isNaN(v[y * g.w + x])) continue;
      let s = 0, k = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy; let xx = x + dx;
        if (g.name === "world") xx = (xx + g.w) % g.w; // wraps east-west
        if (yy < 0 || yy >= g.h || xx < 0 || xx >= g.w) continue;
        const u = v[yy * g.w + xx]; if (!Number.isNaN(u)) { s += u; k++; }
      }
      if (k) nv[y * g.w + x] = s / k;
    }
    v = nv;
  }
  return v;
}

// ---- minimal PNG writer (RGBA, no filter) ----
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

const meta = {
  source: "GEM Global Seismic Hazard Map v2026.1 (Johnson et al. 2026), doi.org/10.5281/zenodo.8409646, CC BY-NC-SA 4.0",
  short: "GEM 2026",
  measure: "Peak ground acceleration on rock with a 10% chance of being exceeded in 50 years (PSHA, ~475-year return period)",
  units: "g",
  classes: CLASSES.map(([v, c]) => ({ min: v, pct_g: Math.round(v * 100), color: c })),
  regions: {},
};
for (const g of grids) {
  const v = fillGaps(g, g.name === "world" ? 1 : 3), rgba = Buffer.alloc(g.w * g.h * 4);
  for (let i = 0; i < v.length; i++) {
    const k = Number.isNaN(v[i]) ? -1 : classOf(v[i]); if (k < 0) continue;
    [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]] = PAL[k]; rgba[i * 4 + 3] = 255;
  }
  const file = `hazard_${g.name}.png`;
  fs.writeFileSync(path.join(OUT, file), png(g.w, g.h, rgba));
  const entry = { file, minLon: g.minLon, maxLon: g.maxLon, minLat: g.minLat, maxLat: g.maxLat, step: g.step };
  let note = "";
  if (g.bbox) {
    const b = g.bbox, x = Math.round(((b.minLon + b.maxLon) / 2 - g.minLon) / g.step), y = Math.round((g.maxLat - (b.minLat + b.maxLat) / 2) / g.step);
    entry.centre_pga_g = +v[y * g.w + x].toFixed(3);
    note = `  centre ${(entry.centre_pga_g * 100).toFixed(1)}% g`;
    meta.regions[g.name] = entry;
  } else meta.world = entry;
  console.log(`${file}: ${g.w}x${g.h}, ${(fs.statSync(path.join(OUT, file)).size / 1024).toFixed(0)} KB${note}`);
}
fs.writeFileSync(path.join(OUT, "hazard.json"), JSON.stringify(meta, null, 1));
console.log("wrote hazard.json");
