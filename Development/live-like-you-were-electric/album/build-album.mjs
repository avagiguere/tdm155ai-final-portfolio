// The mixed scrapbook: 10 themed spreads, each with photos of both of us (work/pNN.jpg and Felicity's work/fNN.jpg),
// on the Canva template pages (template/N.png), with extra Polaroids and circles added where a page has room.
// Wording stays general ("best friends", "our"), never naming who is in a photo.
// Writes pages/aNN.html and renders pages/aNN.png (2000×1600) with headless Edge. Coordinates are in a 1000×800 frame.
// Run: node build-album.mjs [a01 a02 ...]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "pages");
mkdirSync(out, { recursive: true });
const url = (p) => pathToFileURL(path.join(here, p)).href;
const photo = (n) => url(typeof n === "string" ? `work/${n}.jpg` : `work/p${String(n).padStart(2, "0")}.jpg`);
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function tornRect(jag = 1.6, steps = 26) {
  const pts = [];
  const side = (x0, y0, x1, y1) => { for (let i = 0; i < steps; i++) { const t = i / steps; const j = (rnd() - 0.5) * jag; pts.push([x0 + (x1 - x0) * t + (y0 === y1 ? 0 : j), y0 + (y1 - y0) * t + (y0 === y1 ? j : 0)]); } };
  side(0, 0, 100, 0); side(100, 0, 100, 100); side(100, 100, 0, 100); side(0, 100, 0, 0);
  return `polygon(${pts.map(([x, y]) => `${Math.min(100, Math.max(0, x)).toFixed(2)}% ${Math.min(100, Math.max(0, y)).toFixed(2)}%`).join(",")})`;
}
function tornCircle(jag = 2.2, steps = 72) {
  const pts = [];
  for (let i = 0; i < steps; i++) { const a = (i / steps) * Math.PI * 2; const r = 50 - rnd() * jag; pts.push(`${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`); }
  return `polygon(${pts.join(",")})`;
}
const box = (cx, cy, w, h, rot) => `left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg);`;
const polaroid = (cx, cy, w, h, rot, n, { pos = "50% 40%", cap = "", side = 0.055, bottom = 0.16 } = {}) => {
  const s = Math.round(w * side), b = Math.round(h * bottom);
  return `<div class="pol" style="${box(cx, cy, w, h, rot)}padding:${s}px ${s}px ${b}px;"><img src="${photo(n)}" style="object-position:${pos}">${cap ? `<div class="cap" style="height:${b}px;line-height:${b}px">${cap}</div>` : ""}</div>`;
};
const torn = (cx, cy, w, h, rot, n, { pos = "50% 40%" } = {}) =>
  `<div class="torn" style="${box(cx, cy, w, h, rot)}clip-path:${tornRect(2.2)}"><img src="${photo(n)}" style="object-position:${pos};clip-path:${tornRect(2.6)};inset:4%;width:92%;height:92%"></div>`;
const circle = (cx, cy, r, n, { pos = "50% 40%", ring = 16 } = {}) =>
  `<div class="ring" style="${box(cx, cy, 2 * (r + ring), 2 * (r + ring), 0)}clip-path:${tornCircle(3)}"><img src="${photo(n)}" style="object-position:${pos};left:${ring}px;top:${ring}px;width:${2 * r}px;height:${2 * r}px;clip-path:${tornCircle(1.4)}"></div>`;
const tag = (cx, cy, w, h, rot, html, { paper = "cream", align = "left" } = {}) =>
  `<div class="tag ${paper}" style="${box(cx, cy, w, h, rot)}clip-path:${tornRect(2.4, 30)};text-align:${align}">${html}</div>`;

// Each spread: template page + items, drawn in order (later items sit on top).
export const album = {
  a01: { tpl: 5, name: "where-it-all-started", items: [
    polaroid(108, 190, 168, 214, -8, 66, { pos: "50% 35%" }),
    polaroid(366, 186, 306, 268, -6, 69, { pos: "50% 30%" }),
    polaroid(668, 182, 306, 270, 4, "f07", { pos: "40% 40%" }),
    polaroid(183, 430, 312, 226, -3, 49, { pos: "50% 30%" }),
    polaroid(838, 432, 302, 252, 4, "f13"),
    polaroid(495, 446, 396, 306, -1, "f04", { pos: "50% 45%" }),
    polaroid(868, 690, 226, 190, 6, "f10", { pos: "50% 45%" }),
    tag(228, 640, 360, 240, -3, `<div class="script dark" style="font-size:58px;line-height:1">Where it all</div><div class="script dark" style="font-size:66px;line-height:1.05;padding-left:30px">started</div><div class="sans" style="font-size:15px;margin-top:6px;padding-left:34px">est. a long time ago</div>`, { paper: "kraft" }),
  ] },
  a02: { tpl: 8, name: "dressed-for-the-occasion", items: [
    polaroid(220, 290, 292, 428, -5, "f08", { pos: "50% 30%" }),
    polaroid(508, 360, 432, 386, 5, 61, { pos: "50% 35%" }),
    polaroid(762, 512, 336, 438, 4, "f12", { pos: "50% 30%" }),
    polaroid(880, 150, 196, 236, 8, "f06", { pos: "50% 30%" }),
    tag(185, 690, 340, 92, -4, `<div class="hand" style="font-size:24px;line-height:1.6;white-space:nowrap">style, established early</div>`, { paper: "white", align: "center" }),
  ] },
  a03: { tpl: 6, name: "silly-since-day-one", items: [
    circle(452, 393, 138, "f05", { pos: "50% 40%" }),
    circle(773, 393, 136, 50, { pos: "50% 35%" }),
    circle(180, 590, 96, "f01", { pos: "50% 75%" }),
    tag(325, 148, 560, 150, -1, `<div class="marker" style="font-size:42px;line-height:1.15">SILLY SINCE<br>DAY ONE</div><div class="marker" style="position:absolute;right:28px;bottom:22px;font-size:30px">♥</div>`, { paper: "white" }),
  ] },
  a04: { tpl: 2, name: "looking-back", items: [
    torn(332, 262, 486, 352, -8, 67),
    torn(680, 500, 488, 356, 0, "f02", { pos: "50% 22%" }),
    polaroid(870, 690, 210, 176, 6, 56, { pos: "50% 30%" }),
    tag(266, 636, 404, 214, -2, `<div class="hand" style="font-size:24px;line-height:1.75;white-space:nowrap">Some things you only<br>see clearly when you<br>look back.</div>`, { paper: "white" }),
  ] },
  a05: { tpl: 3, name: "the-early-years", items: [
    polaroid(758, 440, 392, 512, 3, 63, { pos: "50% 40%" }),
    polaroid(478, 118, 214, 196, -6, "f09", { pos: "50% 30%" }),
    polaroid(698, 492, 390, 456, 0, "f14", { pos: "50% 30%", cap: "snow days", bottom: 0.2 }),
    tag(220, 318, 372, 400, -1.5, `<div class="serif" style="font-size:72px;line-height:.98">The early<br>years</div><div class="script rust" style="font-size:38px;margin:6px 0 0 6px;white-space:nowrap">snow days &amp; sunshine</div><div class="serif" style="font-size:20px;margin-top:14px">before we knew each other</div>`, { paper: "kraft" }),
  ] },
  a06: { tpl: 7, name: "best-friends", items: [
    polaroid(150, 650, 232, 196, -8, 43, { pos: "50% 60%" }),
    polaroid(405, 238, 478, 382, -7, 39),
    polaroid(472, 553, 412, 300, 2, 21, { pos: "50% 30%" }),
    polaroid(840, 610, 236, 200, 6, "f03", { pos: "60% 55%" }),
    tag(806, 232, 340, 300, 1, `<div class="serif" style="font-size:56px;line-height:1">Best</div><div class="serif" style="font-size:56px;line-height:1">friends</div><div class="script gold" style="font-size:40px;line-height:1.1;margin-left:4px;white-space:nowrap">&amp; a lot of sunsets</div>`, { paper: "white" }),
  ] },
  a07: { tpl: 3, name: "our-bucket-list", items: [
    polaroid(758, 440, 392, 512, 3, 22, { pos: "50% 45%" }),
    polaroid(478, 118, 214, 196, -6, 32, { pos: "50% 35%" }),
    polaroid(698, 492, 390, 456, 0, 15, { pos: "45% 50%", cap: "first stop", bottom: 0.2 }),
    tag(220, 318, 372, 400, -1.5, `<div class="serif" style="font-size:78px;line-height:.98">Our<br>Bucket<br>List</div><div class="script rust" style="font-size:54px;margin:-6px 0 0 60px">starts now!</div><div class="serif" style="font-size:20px;margin-top:14px">Fall 2026</div>`, { paper: "kraft" }),
  ] },
  a08: { tpl: 1, name: "lets-go-on-an-adventure", items: [
    polaroid(96, 692, 176, 150, -6, 27, { pos: "50% 60%" }),
    polaroid(220, 244, 560, 392, -7, 10),
    polaroid(357, 532, 440, 294, -3, 26),
    polaroid(746, 580, 434, 300, -7.6, 33, { pos: "50% 55%" }),
    tag(705, 245, 380, 250, 0, `<div class="serif" style="font-size:52px;line-height:1">Let's go on</div><div class="script rust" style="font-size:58px;line-height:1.1;margin-left:4px;white-space:nowrap">an Adventure!</div><div class="sans" style="font-size:18px;margin:12px 0 0 110px">wherever, whenever</div>`, { paper: "cream" }),
  ] },
  a09: { tpl: 4, name: "our-harvard-stories", items: [
    torn(652, 220, 572, 340, 0, 31),
    polaroid(132, 560, 214, 184, -6, 59, { pos: "50% 55%" }),
    polaroid(870, 505, 306, 420, 12, 12, { pos: "50% 40%" }),
    polaroid(481, 551, 476, 344, 0, 44, { side: 0.05, bottom: 0.1 }),
    tag(195, 175, 340, 190, -2, `<div class="serif" style="font-size:54px;line-height:1">Our Harvard</div><div class="script taupe" style="font-size:66px;line-height:1;margin-left:40px">Stories</div>`, { paper: "white" }),
    tag(188, 334, 396, 86, 0, `<div class="serif" style="font-size:30px;color:#fff;padding-top:6px">the best years</div>`, { paper: "brown" }),
  ] },
  a10: { tpl: 7, name: "so-much-to-see", items: [
    polaroid(150, 650, 232, 196, -8, 9),
    polaroid(405, 238, 478, 382, -7, 57),
    polaroid(472, 553, 412, 300, 2, 45),
    polaroid(840, 610, 236, 200, 6, 20, { pos: "50% 40%" }),
    tag(806, 232, 340, 300, 1, `<div class="serif" style="font-size:56px;line-height:1">So much</div><div class="script gold" style="font-size:70px;line-height:1.05;margin-left:60px">to see</div><div class="serif" style="font-size:22px;margin:26px 0 0 50px">and so much to do</div>`, { paper: "white" }),
  ] },
  a11: { tpl: 8, name: "wheels-up", items: [
    polaroid(220, 290, 292, 428, -5, "plane3", { pos: "50% 50%" }),
    polaroid(508, 360, 432, 386, 5, "plane1", { pos: "50% 40%" }),
    polaroid(762, 512, 336, 438, 4, "plane2", { pos: "50% 40%" }),
    tag(185, 690, 340, 92, -4, `<div class="hand" style="font-size:24px;line-height:1.6;white-space:nowrap">wheels up, window seat</div>`, { paper: "white", align: "center" }),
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
.ring{background:#f3f1ea;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}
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

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const only = process.argv.slice(2);
  for (const [id, { tpl, items }] of Object.entries(album)) {
    if (only.length && !only.includes(id)) continue;
    const file = path.join(out, `${id}.html`);
    writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="stage"><img class="bg" src="${url(`template/${tpl}.png`)}">${items.join("\n")}</div></body></html>`);
    // Edge can hand a launch to an already-running browser and return early: own profile per page, then wait for the file.
    const png = path.join(out, `${id}.png`);
    rmSync(png, { force: true });
    execFileSync(edge, [`--user-data-dir=${path.join(here, ".edge-profiles", id)}`, "--no-first-run", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=1000,800", "--virtual-time-budget=8000", `--screenshot=${png}`, pathToFileURL(file).href], { stdio: "ignore" });
    const until = Date.now() + 90000;
    while (!existsSync(png) && Date.now() < until) execFileSync("node", ["-e", "setTimeout(()=>{},500)"]);
    console.log(existsSync(png) ? `rendered ${id}` : `${id} did not render`);
  }
}
