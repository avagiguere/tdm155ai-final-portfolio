// Builds the scrapbook spreads: each Canva template page (template/N.png) as the background, our photos laid over
// the sample photos in new Polaroid, torn-paper and circle frames, and new title tags over the sample text.
// Writes pages/pageN.html and renders pages/pageN.png (2000×1600) with headless Edge.
// Coordinates are in a 1000×800 frame (half size); Edge renders at 2× device scale.
// Run: node build.mjs [pageNumbers...]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "pages");
mkdirSync(out, { recursive: true });
const url = (p) => pathToFileURL(path.join(here, p)).href;
// A number is one of our photos (work/pNN.jpg); a string names another file in work/ (e.g. "f01", Felicity's photos).
const photo = (n) => url(typeof n === "string" ? `work/${n}.jpg` : `work/p${String(n).padStart(2, "0")}.jpg`);
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// A deterministic wobble so torn edges look the same every render.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function tornRect(jag = 1.6, steps = 26) {
  const pts = [];
  const edge = (x0, y0, x1, y1) => { for (let i = 0; i < steps; i++) { const t = i / steps; const j = (rnd() - 0.5) * jag; pts.push([x0 + (x1 - x0) * t + (y0 === y1 ? 0 : j), y0 + (y1 - y0) * t + (y0 === y1 ? j : 0)]); } };
  edge(0, 0, 100, 0); edge(100, 0, 100, 100); edge(100, 100, 0, 100); edge(0, 100, 0, 0);
  return `polygon(${pts.map(([x, y]) => `${Math.min(100, Math.max(0, x)).toFixed(2)}% ${Math.min(100, Math.max(0, y)).toFixed(2)}%`).join(",")})`;
}
function tornCircle(jag = 2.2, steps = 72) {
  const pts = [];
  for (let i = 0; i < steps; i++) { const a = (i / steps) * Math.PI * 2; const r = 50 - rnd() * jag; pts.push(`${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`); }
  return `polygon(${pts.join(",")})`;
}
const box = (cx, cy, w, h, rot) => `left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);`;

// A Polaroid: white frame, photo inset, thicker bottom (with an optional handwritten caption).
const polaroid = (cx, cy, w, h, rot, n, { pos = "50% 40%", cap = "", side = 0.055, bottom = 0.16 } = {}) => {
  const s = Math.round(w * side), b = Math.round(h * bottom);
  return `<div class="pol" style="${box(cx, cy, w, h, rot)}padding:${s}px ${s}px ${b}px;"><img src="${photo(n)}" style="object-position:${pos}">${cap ? `<div class="cap" style="height:${b}px;line-height:${b}px">${cap}</div>` : ""}</div>`;
};
// A torn-paper photo: a white torn border around a torn-edged photo.
const torn = (cx, cy, w, h, rot, n, { pos = "50% 40%" } = {}) =>
  `<div class="torn" style="${box(cx, cy, w, h, rot)}clip-path:${tornRect(2.2)}"><img src="${photo(n)}" style="object-position:${pos};clip-path:${tornRect(2.6)};inset:4%;width:92%;height:92%"></div>`;
// A circle photo inside a torn white ring.
const circle = (cx, cy, r, n, { pos = "50% 40%", ring = 16 } = {}) =>
  `<div class="ring" style="${box(cx, cy, 2 * (r + ring), 2 * (r + ring), 0)}clip-path:${tornCircle(3)}"><img src="${photo(n)}" style="object-position:${pos};left:${ring}px;top:${ring}px;width:${2 * r}px;height:${2 * r}px;clip-path:${tornCircle(1.4)}"></div>`;
// A torn paper tag holding new text.
const tag = (cx, cy, w, h, rot, html, { paper = "cream", align = "left" } = {}) =>
  `<div class="tag ${paper}" style="${box(cx, cy, w, h, rot)}clip-path:${tornRect(2.4, 30)};text-align:${align}">${html}</div>`;

const pages = {
  // Album page 1: childhood.
  5: [
    polaroid(366, 186, 306, 268, -6, 69, { pos: "50% 30%" }),
    polaroid(668, 182, 306, 270, 4, 49, { pos: "50% 35%" }),
    polaroid(183, 430, 312, 226, -3, 51),
    polaroid(838, 432, 302, 252, 4, 63),
    polaroid(495, 446, 396, 306, -1, 14),
    tag(228, 640, 360, 240, -3, `<div class="script dark" style="font-size:58px;line-height:1">Where it all</div><div class="script dark" style="font-size:66px;line-height:1.05;padding-left:30px">started</div><div class="sans" style="font-size:15px;margin-top:6px;padding-left:34px">est. a long time ago</div>`, { paper: "kraft" }),
  ],
  // Album page 2: growing up, with a note.
  2: [
    torn(332, 262, 486, 352, -8, 67),
    torn(680, 500, 488, 356, 0, 56, { pos: "50% 25%" }),
    tag(266, 636, 404, 214, -2, `<div class="hand" style="font-size:24px;line-height:1.75;white-space:nowrap">Some things you only<br>see clearly when you<br>look back.</div>`, { paper: "white" }),
  ],
  // Album page 3: me and my bestie.
  6: [
    circle(452, 393, 138, 39),
    circle(773, 393, 136, 21, { pos: "50% 35%" }),
    tag(325, 148, 560, 150, -1, `<div class="marker" style="font-size:40px;line-height:1.15">ME, MY BESTIE<br>&amp; A LOT OF SUNSETS</div><div class="marker" style="position:absolute;right:28px;bottom:22px;font-size:26px">2026</div>`, { paper: "white" }),
  ],
  // Album page 4: the bucket list starts.
  3: [
    polaroid(758, 440, 392, 512, 3, 22, { pos: "50% 45%" }),
    polaroid(698, 492, 390, 456, 0, 15, { pos: "45% 50%", cap: "Ava &amp; Felicity", bottom: 0.2 }),
    tag(220, 318, 372, 400, -1.5, `<div class="serif" style="font-size:78px;line-height:.98">Our<br>Bucket<br>List</div><div class="script rust" style="font-size:54px;margin:-6px 0 0 60px">starts now!</div><div class="serif" style="font-size:20px;margin-top:14px">Fall 2026</div>`, { paper: "kraft" }),
  ],
  // Album page 5: adventures.
  1: [
    polaroid(220, 244, 560, 392, -7, 10),
    polaroid(357, 532, 440, 294, -3, 26),
    polaroid(746, 580, 434, 300, -7.6, 33, { pos: "50% 55%" }),
    tag(705, 245, 380, 250, 0, `<div class="serif" style="font-size:52px;line-height:1">Let's go on</div><div class="script rust" style="font-size:58px;line-height:1.1;margin-left:4px;white-space:nowrap">an Adventure!</div><div class="sans" style="font-size:20px;margin:12px 0 0 120px">Ava &amp; Felicity</div>`, { paper: "cream" }),
  ],
  // Album page 6: Harvard.
  4: [
    torn(652, 220, 572, 340, 0, 31),
    polaroid(870, 505, 306, 420, 12, 12, { pos: "50% 40%" }),
    polaroid(481, 551, 476, 344, 0, 44, { side: 0.05, bottom: 0.1 }),
    tag(195, 175, 340, 190, -2, `<div class="serif" style="font-size:54px;line-height:1">My Harvard</div><div class="script taupe" style="font-size:66px;line-height:1;margin-left:40px">Stories</div>`, { paper: "white" }),
    tag(188, 334, 396, 86, 0, `<div class="serif" style="font-size:30px;color:#fff;padding-top:6px">Ava &amp; Felicity</div>`, { paper: "brown" }),
  ],
  // Album page 7: so much to do.
  8: [
    polaroid(220, 290, 292, 428, -5, 27, { pos: "50% 60%" }),
    polaroid(508, 360, 432, 386, 5, 9),
    polaroid(762, 512, 336, 438, 4, 59, { pos: "50% 45%" }),
    tag(185, 690, 330, 92, -4, `<div class="hand" style="font-size:26px;line-height:1.6;white-space:nowrap">so much to do ✓</div>`, { paper: "white", align: "center" }),
  ],
  // Album page 8: so much to see.
  7: [
    polaroid(405, 238, 478, 382, -7, 57),
    polaroid(472, 553, 412, 300, 2, 45),
    tag(806, 232, 340, 300, 1, `<div class="serif" style="font-size:56px;line-height:1">So much</div><div class="script gold" style="font-size:70px;line-height:1.05;margin-left:60px">to see</div><div class="serif" style="font-size:22px;margin:26px 0 0 50px">Ava &amp; Felicity</div>`, { paper: "white" }),
  ],
};

// Felicity growing up: more spreads that reuse the template layouts (tpl = which template page is the background).
const extra = {
  f1: { tpl: 3, items: [
    polaroid(758, 440, 392, 512, 3, "f11", { pos: "50% 35%" }),
    polaroid(478, 118, 214, 196, -6, "f11", { pos: "50% 40%" }),
    polaroid(698, 492, 390, 456, 0, "f01", { pos: "50% 72%", cap: "Felicity", bottom: 0.2 }),
    tag(220, 318, 372, 400, -1.5, `<div class="serif" style="font-size:78px;line-height:.98">Meet<br>Felicity</div><div class="script rust" style="font-size:52px;margin:6px 0 0 30px;white-space:nowrap">always laughing</div><div class="serif" style="font-size:20px;margin-top:14px">the early years</div>`, { paper: "kraft" }),
  ] },
  f5: { tpl: 6, items: [
    circle(452, 393, 138, "f05", { pos: "50% 40%" }),
    circle(773, 393, 136, "f09", { pos: "50% 30%" }),
    tag(325, 148, 560, 150, -1, `<div class="marker" style="font-size:42px;line-height:1.15">SILLY SINCE<br>DAY ONE</div><div class="marker" style="position:absolute;right:28px;bottom:22px;font-size:30px">♥</div>`, { paper: "white" }),
  ] },
  f2: { tpl: 5, items: [
    polaroid(366, 186, 306, 268, -6, "f13"),
    polaroid(668, 182, 306, 270, 4, "f14", { pos: "50% 30%" }),
    polaroid(183, 430, 312, 226, -3, "f10", { pos: "50% 45%" }),
    polaroid(838, 432, 302, 252, 4, "f07", { pos: "40% 40%" }),
    polaroid(495, 446, 396, 306, -1, "f04", { pos: "50% 45%" }),
    tag(228, 640, 360, 240, -3, `<div class="script dark" style="font-size:60px;line-height:1">The early</div><div class="script dark" style="font-size:66px;line-height:1.05;padding-left:40px">years</div><div class="sans" style="font-size:15px;margin-top:6px;padding-left:44px">duck hugs &amp; snow days</div>`, { paper: "kraft" }),
  ] },
  f3: { tpl: 8, items: [
    polaroid(220, 290, 292, 428, -5, "f08", { pos: "50% 30%" }),
    polaroid(508, 360, 432, 386, 5, "f06", { pos: "50% 35%" }),
    polaroid(762, 512, 336, 438, 4, "f12", { pos: "50% 30%" }),
    tag(185, 690, 340, 92, -4, `<div class="hand" style="font-size:24px;line-height:1.6;white-space:nowrap">style, established early</div>`, { paper: "white", align: "center" }),
  ] },
  f4: { tpl: 2, items: [
    torn(332, 262, 486, 352, -8, "f02", { pos: "50% 22%" }),
    torn(680, 500, 488, 356, 0, "f03", { pos: "50% 55%" }),
    tag(266, 636, 404, 214, -2, `<div class="hand" style="font-size:24px;line-height:1.75;white-space:nowrap">Felicity, long before<br>she was my bestie.</div>`, { paper: "white" }),
  ] },
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500&family=Alex+Brush&family=Gochi+Hand&family=Permanent+Marker&family=Montserrat:wght@500&family=Homemade+Apple&display=block');
*{box-sizing:border-box;margin:0}
html,body{width:1000px;height:800px;overflow:hidden;background:#000}
.stage{position:relative;width:1000px;height:800px;overflow:hidden}
.bg{position:absolute;inset:0;width:1000px;height:800px}
.pol,.torn,.ring,.tag{position:absolute}
.pol{background:#f6f3ec;box-shadow:0 6px 14px rgba(40,25,10,.35),0 1px 2px rgba(0,0,0,.25)}
.pol img{display:block;width:100%;height:100%;object-fit:cover}
.pol .cap{position:absolute;left:0;right:0;bottom:0;text-align:center;font:500 26px 'Playfair Display',serif;color:#2b2622}
.torn{background:#fbfaf6;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3))}
.torn img,.ring img{position:absolute;object-fit:cover}
.ring{background:#f3f1ea}
.tag{padding:22px 26px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.25))}
.tag.cream{background:#efe2c8}
.tag.kraft{background:#e3c9a0}
.tag.white{background:#f7f5ef}
.tag.brown{background:#b0875a}
.serif{font-family:'Playfair Display',serif;color:#2f2a26}
.script{font-family:'Alex Brush',cursive}
.script.dark{color:#231d19}.script.rust{color:#b5623a}.script.taupe{color:#9b7d6a}.script.gold{color:#c58a45}
.hand{font-family:'Homemade Apple',cursive;color:#4a2f22}
.marker{font-family:'Gochi Hand',cursive;color:#3f4a42;letter-spacing:.06em}
.sans{font-family:'Montserrat',sans-serif;color:#3a332e}
`;

const only = process.argv.slice(2);
const all = [...Object.entries(pages).map(([n, items]) => [n, n, items]), ...Object.entries(extra).map(([n, x]) => [n, x.tpl, x.items])];
for (const [n, tpl, items] of all) {
  if (only.length && !only.includes(String(n))) continue;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="stage"><img class="bg" src="${url(`template/${tpl}.png`)}">${items.join("\n")}</div></body></html>`;
  const file = path.join(out, `page${n}.html`);
  writeFileSync(file, html);
  // Edge can hand a launch to a browser that's already running and return at once, so each page gets its own
  // throwaway profile, and we wait for the screenshot file to appear.
  const png = path.join(out, `page${n}.png`);
  rmSync(png, { force: true });
  execFileSync(edge, [`--user-data-dir=${path.join(here, ".edge-profiles", `p${n}`)}`, "--no-first-run", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=1000,800", "--virtual-time-budget=8000", `--screenshot=${png}`, pathToFileURL(file).href], { stdio: "ignore" });
  const until = Date.now() + 90000;
  while (!existsSync(png) && Date.now() < until) execFileSync("node", ["-e", "setTimeout(()=>{},500)"]);
  console.log(existsSync(png) ? `rendered page ${n}` : `page ${n} did not render`);
}
