// Packs each region's results into explorer/data/<region>.json for the interactive explorer.
// Run after the analysis:  node explorer/build-data.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { readCsv, loadRegions } from "../src/lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const out = path.join(here, "data");
fs.mkdirSync(out, { recursive: true });
const regions = loadRegions();

// Plain-language stories for readers new to earthquakes. Quake dates, magnitudes and places come from each
// region's catalog (output/<region>/live_quakes.csv); context notes are kept to well-documented facts.
const STORIES = {
  oklahoma_wide: {
    cause: "disposal",
    title: "Wastewater pumped deep underground",
    how: "Oil wells in Oklahoma bring up far more salty water than oil. Companies get rid of that water by pumping it down disposal wells, often into the Arbuckle layer, which sits right on top of the hard 'basement' rock where old faults lie. The extra water raises the pressure in the rock. When that pressure reaches a fault, it pushes the two sides apart a little, so they can slip.",
    analogy: "Think of an air-hockey puck resting on the table. With the air off it stays put; turn the air on and the slightest nudge sends it sliding. Injected water does the same to a fault that was already under stress.",
    why: "Oklahoma went from about 2 quakes of magnitude 3 or more per year before 2009 to about 900 in 2015. After regulators ordered injection cuts in 2015–2016, the numbers fell. In this project's data, earthquakes followed changes in injection about 18 months later.",
    quakes: [
      { date: "2016-09-03", note: "The largest earthquake recorded in Oklahoma. Regulators ordered nearby disposal wells to shut down." },
      { date: "2011-11-06", note: "Damaged homes near Prague. Scientists linked it to wastewater injection (Keranen et al., 2013, Geology)." },
      { date: "2016-11-07", note: "Damaged buildings in Cushing, a town home to one of the world's largest oil-storage hubs." },
      { date: "2024-02-03", note: "Struck almost the same spot as the 2011 Prague quake, years after injection cuts: faults can stay sensitive for a long time." },
    ],
  },
  permian: {
    cause: "disposal",
    title: "Wastewater disposal and fracking in a booming oil field",
    how: "The Permian Basin is the busiest oil field in the US. It produces huge volumes of salty water, which is pumped back underground, some into shallow layers and some into deep ones near basement faults. Fracking adds short bursts of very high-pressure fluid to crack the oil-bearing rock. Both raise pressure in the rock and can nudge nearby faults into slipping.",
    analogy: "Like slowly over-inflating a balloon pressed against a crack in a wall: the pressure has to go somewhere, and weak spots give way first.",
    why: "Earthquakes here climbed sharply after 2017. Texas set up 'seismic response areas' that limit disposal. In this project's data, earthquakes followed changes in injection about 2–3 years later.",
    quakes: [
      { date: "2022-11-16", note: "Among the largest earthquakes recorded in Texas, in the Coalson Draw area of Reeves County, the heart of the region's disposal activity." },
      { date: "2025-05-04", note: "Equal in size to the 2022 quake, in the same western Delaware Basin cluster near the Texas–New Mexico line." },
      { date: "2022-12-16", note: "Hit the Midland Basin side, near the Stanton seismic response area." },
    ],
  },
  groningen_wide: {
    cause: "extraction",
    title: "Pulling natural gas out of the ground",
    how: "The Groningen gas field, about 3 km below farmland in the north of the Netherlands, was one of the largest in Europe. As gas was taken out, the pressure inside the porous sandstone dropped and the rock slowly compacted, like a sponge being squeezed. That compaction strains the faults that cut through the reservoir until they slip.",
    analogy: "Picture a stack of books with a few loose pages sticking out. Squeeze the stack and the loose pages get pushed and suddenly slide.",
    why: "Because the quakes start only 3 km down, in soft ground, even small ones (around magnitude 3) shake houses hard and crack old brick homes. Tens of thousands of homes needed damage claims or strengthening. Production was cut from 2014 and the field was closed in 2024. In this project's data, two production clusters went from 9 and 7 quakes to none in the five years after they were shut.",
    quakes: [
      { date: "2012-08-16", note: "The largest Groningen earthquake. It made the risk clear to the public and led to production cuts." },
      { date: "2018-01-08", note: "Followed within weeks by the government decision to end gas production at Groningen." },
      { date: "2025-11-14", note: "Happened after the field closed in 2024. The rock keeps adjusting for years, so quakes slowly fade rather than stop at once." },
    ],
  },
  koyna_wide: {
    cause: "reservoir",
    title: "Filling a deep reservoir behind a dam",
    how: "The Koyna dam created a deep lake, Shivajisagar, filled from 1962. The water's enormous weight presses down on the rock, and water seeps into cracks below, raising the pressure on faults. Every year the monsoon fills the lake and the dry season drains it, so the faults are pushed and released on a yearly cycle. The nearby Warna reservoir, filled from 1985, added to it.",
    analogy: "Like pressing down on a cracked table again and again: each push might do nothing, until one day the crack finally gives.",
    why: "The Koyna–Warna area has had small and moderate earthquakes for decades, often after the reservoirs fill. It is the classic example of reservoir-triggered seismicity.",
    quakes: [
      { date: "1967-12-10", note: "Killed about 180 people and destroyed much of Koyna Nagar. It's the largest known earthquake triggered by a reservoir (often given as M6.3; this catalog lists M6.5)." },
      { date: "2000-09-05", note: "One of many moderate quakes since 1967, showing that triggering here keeps going decades after filling." },
    ],
  },
};

// Region settings for the explorer. Headlines summarise the results written up in the README.
const REGIONS = [
  {
    key: "oklahoma_wide", radius: 15, short: "Oklahoma + S. Kansas",
    trigger: "Wastewater injection",
    headline: "Across state lines: disposal wells average 7.4 mainshocks within 15 km in Oklahoma, 2.8 in southern Kansas and 0.3 in the Texas Panhandle, against 1.6 at random points. The 72 Kansas wells named in the state's 2015–16 earthquake orders average 10.",
    places: [["Oklahoma City", 35.47, -97.52], ["Tulsa", 36.15, -95.99], ["Pawnee", 36.34, -96.80], ["Prague", 35.49, -96.69], ["Cushing", 35.98, -96.77], ["Fairview", 36.27, -98.48], ["Wichita", 37.69, -97.34], ["Anthony", 37.15, -98.03], ["Amarillo", 35.22, -101.83]],
  },
  {
    key: "permian", radius: 15, short: "Permian Basin",
    trigger: "Injection and fracking",
    headline: "Projects see about 4× the seismicity of random points. After fracking starts, 88 of 839 pads show a rate rise (42 expected by chance). The biggest cluster, near Pecos, has few catalogued projects: a gap in what the agent could reach.",
    places: [["Midland", 32.0, -102.08], ["Odessa", 31.85, -102.37], ["Pecos", 31.42, -103.49], ["Carlsbad", 32.42, -104.23], ["Snyder", 32.72, -100.92]],
  },
  {
    key: "groningen_wide", radius: 10, short: "North Netherlands",
    trigger: "Gas extraction",
    headline: "Groningen-field clusters average 41 nearby earthquakes; the 99 small gas fields around them average 2.7. Schaapbulten and Oudeweg went from 9 and 7 quakes to 0 in the five years after shut-in (significant after correction).",
    places: [["Groningen", 53.22, 6.57], ["Leeuwarden", 53.2, 5.8], ["Assen", 52.99, 6.56], ["Emmen", 52.79, 6.9], ["Loppersum", 53.33, 6.75]],
  },
  {
    key: "koyna_wide", radius: 15, short: "Koyna–Warna",
    trigger: "Reservoir impoundment",
    headline: "Across 287 dams there is no excess seismicity overall, but the blind ranking puts Warna 1st and Koyna 3rd: the two reservoirs known to trigger earthquakes.",
    places: [["Satara", 17.68, 74.0], ["Kolhapur", 16.7, 74.24], ["Ratnagiri", 16.99, 73.31], ["Karad", 17.29, 74.18], ["Koynanagar", 17.4, 73.75]],
  },
];

const num = (v) => (v === "" || v == null || v === "NA" || Number.isNaN(Number(v)) ? null : Number(v));
const decYear = (iso) => {
  const d = new Date(String(iso).replace(/(\.\d{3})\d+/, "$1") + (String(iso).endsWith("Z") ? "" : "Z"));
  const y = d.getUTCFullYear();
  return y + (d - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
};
const key = (name, lat, lon) => `${name}|${Number(lat).toFixed(3)}|${Number(lon).toFixed(3)}`;

for (const r of REGIONS) {
  const cfg = regions[r.key];
  const dir = path.join(root, "output", r.key);
  const adir = path.join(dir, "analysis");
  const summaryLines = fs.readFileSync(path.join(adir, "summary.txt"), "utf8").split("\n").map((s) => s.trim()).filter(Boolean);
  const summaryText = summaryLines.join("\n");
  const mc = Number(/using Mc = ([\d.]+)/.exec(summaryText)[1]);
  const g = /within [\d.]+ km: projects ([\d.]+) vs random points ([\d.]+) \(group p = ([\d.]+)\)/.exec(summaryText);

  // Earthquakes at or above Mc, flagged if kept after declustering.
  const qfile = fs.existsSync(path.join(dir, "quakes.csv")) ? path.join(dir, "quakes.csv") : path.join(dir, "comcat.csv");
  const mainshocks = new Set(readCsv(path.join(adir, "quakes_declustered.csv")).map((q) => q.id));
  const quakes = readCsv(qfile)
    .filter((q) => q.type === "earthquake" && num(q.mag) != null && Number(q.mag) >= mc - 1e-9)
    .map((q) => [+decYear(q.time).toFixed(3), +Number(q.latitude).toFixed(3), +Number(q.longitude).toFixed(3), +Number(q.mag).toFixed(1), mainshocks.has(q.id) ? 1 : 0])
    .filter((q) => Number.isFinite(q[0]))
    .sort((a, b) => a[0] - b[0]);

  // Projects: statistics joined to the catalog's descriptive fields.
  const details = new Map(readCsv(path.join(dir, "projects_catalog.csv")).map((p) => [key(p.project_name, p.latitude, p.longitude), p]));
  const results = readCsv(path.join(adir, "project_results.csv"));
  const projects = results.map((p, i) => {
    const d = details.get(key(p.project_name, p.latitude, p.longitude)) ?? {};
    return {
      id: i,
      name: p.project_name,
      type: p.activity_type,
      lat: +Number(p.latitude).toFixed(4),
      lon: +Number(p.longitude).toFixed(4),
      prec: p.location_precision,
      start: d.start_date || null,
      end: d.end_date || null,
      op: d.operator || null,
      vol: d.volume_or_rate || null,
      depth: d.depth_or_formation || null,
      link: d.source_reports_seismicity_link === "true",
      url: (d.source_url || "").split(" | ")[0] || null,
      src: (d.source_title || "").split(" | ")[0] || null,
      srcType: (d.source_type || "").split(" | ")[0] || null,
      n: num(p.n_quakes_total),
      p: num(p.p_vs_random),
      q: num(p.q_vs_random),
      nb: num(p.n_before), na: num(p.n_after), rr: num(p.rate_ratio), pr: num(p.p_rate_vs_random), qr: num(p.q_rate_vs_random),
      nbe: num(p.n_before_end), nae: num(p.n_after_end), sr: num(p.shutin_rate_ratio), ps: num(p.p_shutin_vs_random), qs: num(p.q_shutin_vs_random),
    };
  });

  const recallRows = readCsv(path.join(dir, "hiquake_recall.csv"));
  const hiquake = recallRows.map((h) => ({ name: h.hiquake_name, type: h.hiquake_type, lat: num(h.hiquake_lat), lon: num(h.hiquake_lon), found: h.found_by_agent === "true" }));

  // Early-warning backtest + current watch list (analysis/precursors.mjs), and the last 90 days of live data.
  const watchFile = path.join(dir, "precursors", "watch.json");
  const watch = fs.existsSync(watchFile) ? JSON.parse(fs.readFileSync(watchFile, "utf8")) : null;
  // Injection vs seismicity (analysis/injection-lag.mjs): yearly totals for the timeline plus the best lag.
  // Oklahoma + Kansas uses the Oklahoma-only series: Kansas reporting jumps (2013, 2015) break the timing test.
  // North Netherlands uses Groningen-field gas production; Koyna uses reservoir water level (if available).
  const LAG_DIR = { oklahoma_wide: "injection_ok", groningen_wide: "driver_groningen", koyna_wide: "driver" };
  const lagFile = path.join(dir, LAG_DIR[r.key] ?? "injection", "lag.json");
  let injection = null;
  if (fs.existsSync(lagFile)) {
    const L = JSON.parse(fs.readFileSync(lagFile, "utf8"));
    const yearly = {}, n = {};
    const isLevel = L.driver === "water level";
    for (const [month, v] of L.monthly) {
      const y = +month.slice(0, 4);
      if (isLevel && !(v > 0)) continue; // months without a level reading
      yearly[y] = (yearly[y] ?? 0) + v; n[y] = (n[y] ?? 0) + 1;
    }
    if (isLevel) for (const y in yearly) yearly[y] = +(yearly[y] / n[y]).toFixed(2);
    injection = { driver: L.driver ?? "injection", valueCol: L.valueCol ?? "volume_bbl", mc: L.mc, from: L.from, to: L.to, wells: L.wells, best_levels: L.best_levels, best_changes: L.best_changes, yearly };
  }
  let recent = [];
  let story = null;
  let freshness = null;
  const liveFile = path.join(dir, "live_quakes.csv");
  if (fs.existsSync(liveFile)) {
    const live = readCsv(liveFile).filter((q) => q.type === "earthquake" && num(q.mag) != null);
    // "Last updated" stamp: when the catalog was downloaded, and the newest earthquake in it.
    const newest = live.reduce((m, q) => (q.time > m ? q.time : m), "");
    freshness = { downloaded: fs.statSync(liveFile).mtime.toISOString(), latest_event: newest.slice(0, 10), built: new Date().toISOString() };
    // Notable quakes: look up each story date in the catalog (largest event that day) for magnitude, place, depth.
    const s = STORIES[r.key];
    if (s) {
      story = { ...s, quakes: s.quakes.map((n) => {
        const same = live.filter((q) => q.time.startsWith(n.date)).sort((a, z) => z.mag - a.mag)[0];
        return same ? { date: n.date, mag: +Number(same.mag).toFixed(1), place: same.place, depth: +Number(same.depth).toFixed(1), lat: +same.latitude, lon: +same.longitude, note: n.note } : null;
      }).filter(Boolean) };
    }
    const lastT = Math.max(...live.map((q) => Date.parse(q.time.endsWith("Z") ? q.time : q.time + "Z")));
    recent = live
      .filter((q) => Date.parse(q.time.endsWith("Z") ? q.time : q.time + "Z") > lastT - 90 * 86400000)
      .map((q) => [q.time.slice(0, 10), +Number(q.latitude).toFixed(3), +Number(q.longitude).toFixed(3), +Number(q.mag).toFixed(1)]);
  }

  const outlines = JSON.parse(fs.readFileSync(path.join(here, "outlines", `outlines-${r.key}.json`), "utf8"));
  const data = {
    key: r.key, short: r.short, name: cfg.name, trigger: r.trigger, headline: r.headline, places: r.places,
    bbox: cfg.bbox, radius: r.radius, mc,
    catalog: { usgs: "USGS ComCat", knmi: "KNMI", isc: "ISC" }[cfg.quake_catalog ?? "usgs"],
    years: [Math.floor(quakes[0][0]), Math.floor(quakes.at(-1)[0])],
    group: g ? { projects: +g[1], random: +g[2], p: +g[3] } : null,
    recall: { radius: 25, found: hiquake.filter((h) => h.found).length, total: hiquake.length },
    summary: summaryLines.filter((l) => !/^Caveats|^poorer|^set to|^Results and figures/.test(l)),
    outlines, quakes, projects, hiquake, watch, recent, injection, story, freshness,
  };
  const file = path.join(out, `${r.key}.json`);
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`${r.key}: ${quakes.length} quakes, ${projects.length} projects, ${hiquake.length} HiQuake -> ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
