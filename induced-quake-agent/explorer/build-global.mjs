// Packs the worldwide scan (analysis/global-scan.mjs) and the research findings into explorer/data/global.json.
// Run after the scan and after research files exist: node explorer/build-global.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { readCsv, loadRegions } from "../src/lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const G = path.join(root, "output", "global");
const round = (lines, d = 1) => lines.map((l) => l.map(([x, y]) => [+x.toFixed(d), +y.toFixed(d)]));

const scan = JSON.parse(fs.readFileSync(path.join(G, "candidates.json"), "utf8"));
const targets = JSON.parse(fs.readFileSync(path.join(G, "research_targets.json"), "utf8"));
const researchDir = path.join(G, "research");
const findings = new Map();
if (fs.existsSync(researchDir)) {
  for (const f of fs.readdirSync(researchDir).filter((f) => f.endsWith(".json"))) {
    for (const r of JSON.parse(fs.readFileSync(path.join(researchDir, f), "utf8"))) findings.set(r.id, r);
  }
}
const researched = targets.map((t) => {
  const r = findings.get(t.id) ?? {};
  return {
    id: t.id, name: r.name ?? t.place, lat: t.lat, lon: t.lon, catalog: t.catalog,
    recent: t.recent_events, expected: t.expected, ratio: t.ratio, largest_m: t.largest_m, largest_date: t.largest_date,
    place: t.place, depth: t.median_depth_km, plate_km: t.plate_boundary_km, by_year: t.by_year,
    status: r.status ?? "not yet researched", confidence: r.confidence ?? null,
    activities: r.activities ?? [], plain: r.plain_explanation ?? null, evidence: r.evidence ?? null, sources: r.sources ?? [],
  };
});
const others = scan.clusters
  .filter((c) => !targets.some((t) => t.lat === c.lat && t.lon === c.lon))
  .map((c) => [c.lat, c.lon, c.screen, c.recent_events, c.largest_m, c.place]);
const hq = readCsv(path.join(root, "output", "hiquake", "hiquake.csv"))
  .map((r) => [parseFloat(r["Latitude (approximate)"]), parseFloat(r["Longitude (approximate)"]), r["Project name"], r["Earthquake cause (main class)"], r.Country])
  .filter((h) => Number.isFinite(h[0]) && Number.isFinite(h[1]))
  .map(([a, b, ...rest]) => [+a.toFixed(2), +b.toFixed(2), ...rest]);
const regions = loadRegions();
const study = ["oklahoma_wide", "permian", "groningen_wide", "koyna_wide"].map((k) => ({ key: k, name: regions[k].name, bbox: regions[k].bbox }));
// "Last updated" stamp: when the USGS catalogs were downloaded and the newest earthquake in them.
const catFiles = ["world_m4.csv", "na_m25.csv"].map((f) => path.join(G, f)).filter((f) => fs.existsSync(f));
let newest = "";
for (const f of catFiles) for (const r of readCsv(f)) if (r.type === "earthquake" && r.time > newest) newest = r.time;
const freshness = {
  downloaded: new Date(Math.max(...catFiles.map((f) => fs.statSync(f).mtimeMs))).toISOString(),
  latest_event: newest.slice(0, 10), scanned: scan.generated, built: new Date().toISOString(),
};
const data = {
  generated: scan.generated, baseline: scan.baseline, recent: scan.recent, freshness,
  world: JSON.parse(fs.readFileSync(path.join(here, "outlines", "world.json"), "utf8")),
  plates: round(JSON.parse(fs.readFileSync(path.join(G, "plate_boundaries.json"), "utf8"))),
  researched, others, hq, study,
  counts: scan.clusters.reduce((m, c) => ((m[c.screen] = (m[c.screen] ?? 0) + 1), m), {}),
};
const out = path.join(here, "data", "global.json");
fs.writeFileSync(out, JSON.stringify(data));
const st = researched.reduce((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
console.log(`global.json: ${researched.length} researched (${JSON.stringify(st)}), ${others.length} other clusters, ${hq.length} HiQuake -> ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
