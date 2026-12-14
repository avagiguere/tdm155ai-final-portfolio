// Renders the music video as segments (seg/NNN.mp4, 1920×1080, 24 fps), then joins them with master.wav.
// Oasis half: the live composites from the program feed (b). McGraw half: the clean camera (c), keyed onto a white void
// with floating black-and-white screens, like the official video.
// Usage: node render.mjs [segment numbers…]   (no args = all, then join)
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import * as tl from "./timeline.mjs";

const DL = "C:/Users/avagi/Downloads/";
const B = DL + readdirSync(DL).find((f) => f.startsWith("hyper_b_")), C = DL + readdirSync(DL).find((f) => f.startsWith("hyper_c_"));
const ALBUM = "C:/Users/avagi/OneDrive/tdm155ai - ava giguere/Development/tdm155ai-week-5/tracker/album/final/web/";
const FPS = tl.FPS, f3 = (x) => x.toFixed(3);
mkdirSync("seg", { recursive: true });
mkdirSync("scr", { recursive: true });
const KEY = "chromakey=0x64B25A:0.06:0.03,despill=type=green:mix=0.5";
const PLATE = { x: 610, y: 0, w: 2380, h: 2100 }; // the green area of the 4K frame

// ---------- floating screens: short black-and-white clips from the program feed ----------
const SCREENS = { light: 1641, mount: 465, sky2: 536, bull: 1362, climb: 1781, cliff3: 1891, laser: 2960, green: 2875 };
function makeScreens() {
  for (const [k, t] of Object.entries(SCREENS)) {
    const out = `scr/${k}.mp4`;
    if (existsSync(out)) continue;
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(t), "-t", k === "sky2" ? "3.5" : "10", "-i", B, "-an", "-vf", k.startsWith("cliff") ? "crop=3240:1822:300:300,scale=960:540,hue=s=0,eq=contrast=1.12:brightness=0.02" : "crop=3720:2092:60:40,scale=960:540,hue=s=0,eq=contrast=1.12:brightness=0.02", "-r", "24", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out]);
    console.log("screen", k);
  }
}

// ---------- tracking: where the people are in a camera frame, for punch-ins ----------
function track(cam, two = false) {
  const W = 238, H = 210;
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-ss", f3(cam), "-i", C, "-frames:v", "1", "-vf", `crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y},scale=${W}:${H},${KEY.split(",")[0]},format=yuva420p,alphaextract,format=gray`, "-f", "rawvideo", "-"]);
  const cols = [];
  for (let x = 0; x < W; x++) { let n = 0; for (let y = 20; y < 130; y++) if (raw[y * W + x] > 160) n++; if (n >= 4) cols.push(x); }
  if (!cols.length) return null;
  const x0 = cols[0], x1 = cols[cols.length - 1];
  let top = H; for (const x of cols) for (let y = 0; y < top; y++) if (raw[y * W + x] > 160) { top = y; break; }
  const s = PLATE.w / W;
  let w = two ? Math.max(2100, (x1 - x0) * s + 700) : 2000, h = Math.round((w * 9) / 16);
  w = Math.round(w);
  const cx = PLATE.x + ((x0 + x1) / 2) * s;
  const x = Math.round(Math.min(Math.max(cx - w / 2, PLATE.x), PLATE.x + PLATE.w - w));
  const y = Math.round(Math.min(Math.max(top * s - 110, 0), PLATE.h - h));
  return { x, y, w, h };
}

// ---------- segment builders: each returns ffmpeg input args and a filter graph ending in [v] ----------
const bWide = "crop=3720:2092:60:40,scale=1920:1080";
const bCrop = (cx, cy, z) => { const w = Math.round(3840 / z), h = Math.round(2160 / z); return `crop=${w}:${h}:${Math.round(cx * 3840 - w / 2)}:${Math.round(cy * 2160 - h / 2)},scale=1920:1080`; };
const look = { med: bCrop(0.535, 0.47, 1.45), close: bCrop(0.535, 0.36, 2.1), mont: bCrop(0.5, 0.5, 1.3), cliff: "crop=3240:1822:300:300,scale=1920:1080" };
function bShot(cam, dur, mode = "wide", { flash = false, title = false, fadeFromBlack = false } = {}) {
  const ins = ["-ss", f3(cam), "-t", f3(dur + 0.5), "-i", B];
  let g = `[0:v]${mode === "wide" ? bWide : look[mode]},setsar=1,fps=${FPS}`;
  if (fadeFromBlack) g += ",fade=in:st=0:d=0.8";
  if (flash) g += ",fade=in:st=0:d=0.17:color=white";
  if (title) { ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(dur + 0.5), "-i", "gfx/title.png"); return { ins, g: `${g}[a];[1:v]format=rgba,fade=in:st=1.2:d=1.2:alpha=1,fade=out:st=${f3(dur - 1.6)}:d=1.2:alpha=1[t];[a][t]overlay[v]` }; }
  return { ins, g: g + "[v]" };
}
// White room with floating screens and the keyed plate (wide or tracked punch-in).
const VOID = (dur) => ["-f", "lavfi", "-t", f3(dur + 0.5), "-i", `color=c=0xF7F6F2:s=1920x1080:r=${FPS},vignette=angle=PI/4.2`];
function screenFilters(screens, first, dur) {
  // screens: [{src, x, y, w, rot, dx, dy, still}]
  const ins = [], g = [];
  screens.forEach((s, i) => {
    if (s.still) ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(dur + 0.5), "-i", s.src);
    else ins.push("-stream_loop", "-1", "-t", f3(dur + 0.5), "-i", s.src);
    const r = `${s.rot}*PI/180`;
    g.push(`[${first + i}:v]scale=${s.w}:-2,${s.bw ? "hue=s=0," : ""}format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate=a=${r}:c=none:ow=rotw(${r}):oh=roth(${r}),fade=in:st=${s.at || 0}:d=0.7:alpha=1[s${i}]`);
  });
  return { ins, g };
}
function voidShot(cam, dur, { mode = "wide", screens = [], plateX = 0, plateScale = 1, fadePlate = 0, two = false } = {}) {
  const ins = [...VOID(dur)];
  const sf = screenFilters(screens, 1, dur);
  ins.push(...sf.ins);
  const pi = 1 + screens.length;
  ins.push("-ss", f3(cam), "-t", f3(dur + 0.5), "-i", C);
  const g = [...sf.g];
  let last = "[0:v]";
  screens.forEach((s, i) => { g.push(`${last}[s${i}]overlay=x='${s.x}+${s.dx || 0}*t':y='${s.y}+${s.dy || 0}*t':eof_action=pass[b${i}]`); last = `[b${i}]`; });
  let crop = `crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y}`, ow = Math.round(1224 * plateScale), oh = Math.round(1080 * plateScale), ox = Math.round((1920 - ow) / 2 + plateX), oy = 1080 - oh;
  if (mode === "med") { const r = track(cam + dur / 2, two); if (r) { crop = `crop=${r.w}:${r.h}:${r.x}:${r.y}`; ow = 1920; oh = 1080; ox = 0; oy = 0; } }
  g.push(`[${pi}:v]${crop},${KEY},scale=${ow}:${oh},setsar=1,fps=${FPS},format=yuva420p${fadePlate ? `,fade=in:st=0:d=${fadePlate}:alpha=1` : ""}[p]`);
  g.push(`${last}[p]overlay=x=${ox}:y=${oy}[v]`);
  return { ins, g: g.join(";") };
}

// ---------- the edit ----------
const segs = [];
const at = (t0, t1, make) => segs.push({ t0, t1, make });
// Oasis half. Output time 0 = song time oIn.
const oT = (s) => s - tl.oIn, bar = tl.barO;
at(oT(tl.oIn), oT(tl.oIn + 6 * bar), (d) => bShot(2965, d, "wide", { title: true, fadeFromBlack: true }));
const montage = [[465, "wide"], [536, "wide"], [1362, "wide"], [1400, "mont"], [1781, "wide"], [1891, "cliff"], [1897, "cliff"], [1641, "wide"], [2862, "wide"], [2875, "wide"], [2992, "wide"], [3030, "wide"]];
montage.forEach(([cam, mode], i) => { const s = tl.oIn + (6 + 2 * i) * bar; at(oT(s), oT(s + 2 * bar), (d) => bShot(cam, d, mode, { flash: i === 0 })); });
const sync = ["wide", "med", "wide", "close", "wide", "med", "close", "wide", "med", "wide"];
sync.forEach((mode, i) => { const s = tl.oIn + (30 + 2 * i) * bar; at(oT(s), oT(s + 2 * bar), (d) => bShot(s + tl.OFF.bO, d, mode, { flash: i % 2 === 0 })); });
// The link: freeze, drain to black and white, shrink onto the first floating screen.
const scr0 = { x: 150, y: 230, w: 840, rot: 0 };
at(tl.T.o1, tl.T.link1, (d) => {
  const p = `clip((t-0.85)/0.6,0,1)`, e = `(${p})*(${p})*(3-2*(${p}))`;
  return { ins: [...VOID(d), "-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx/freeze.png"],
    g: `[1:v]hue=s='max(0,1-t/0.9)',scale=w='1920-(1920-${scr0.w})*${e}':h=-2:eval=frame,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED:eval=frame[f];[0:v][f]overlay=x='(W-w)/2+(${scr0.x + (scr0.w + 18) / 2}-W/2)*${e}':y='(H-h)/2+(${scr0.y + Math.round((scr0.w * 9) / 16 + 18) / 2}-H/2)*${e}':eval=frame[v]` };
});
// McGraw half. Output time = T.m0 + song time (before the jump), T.mJ + (song - mJumpTo) after.
const mT = (s) => (s <= tl.mJumpFrom ? tl.T.m0 + s : tl.T.mJ + (s - tl.mJumpTo));
const S = (k, o) => ({ src: `scr/${k}.mp4`, bw: false, ...o });
const left = (k, o = {}) => S(k, { x: 90, y: 200, w: 560, rot: -5, dx: 6, dy: -2, ...o }), right = (k, o = {}) => S(k, { x: 1290, y: 160, w: 520, rot: 4, dx: -5, dy: 3, ...o }), low = (k, o = {}) => S(k, { x: 1330, y: 640, w: 430, rot: -3, dx: -4, dy: -3, ...o });
const mb = tl.barM, d0 = tl.M.down0;
// Intro: the frozen moment on a screen, the performer fades in.
at(mT(0), mT(d0), (d) => voidShot(0 + tl.OFF.cM1, d, { screens: [{ src: "gfx/freeze.png", still: true, bw: true, ...scr0, dx: 3, dy: -1 }], plateX: 330, plateScale: 0.92, fadePlate: 2.5 }));
const m1 = [["wide", [left("light"), right("mount", { at: 1.5 })]], ["med"], ["wide", [right("laser"), low("green", { at: 2 })]], ["med"], ["wide", [left("cliff3"), right("light", { at: 1.2 })]], ["med"],
  ["wide", [right("sky2")]], ["med"], ["wide", [left("mount"), low("climb", { at: 1.5 })]], ["med"], ["wide", [right("bull"), left("cliff3", { at: 1.5 })]]];
m1.forEach(([mode, screens = []], i) => { const s = d0 + 2 * i * mb; const e = Math.min(s + 2 * mb, tl.mJumpFrom); if (s >= tl.mJumpFrom) return; at(mT(s), mT(e), (d) => voidShot(s + tl.OFF.cM1, d, { mode, screens })); });
// After the jump: solo, then both together from about song 205.
const m2start = tl.mJumpTo, m2 = [];
for (let s = m2start, i = 0; s < 247.5; i++) { const e = Math.min(s + 2 * mb, 247.5); m2.push([s, e, i]); s = e; }
const scrSets = [[left("laser"), right("bull", { at: 1 })], [right("climb"), low("sky2", { at: 1.5 })], [left("light"), right("cliff3", { at: 1 })], [right("green"), low("mount", { at: 1 })]];
m2.forEach(([s, e, i]) => at(mT(s), mT(e), (d) => voidShot(s + tl.OFF.cM2, d, i % 2 ? { mode: "med", two: s > 204 } : { screens: scrSets[(i / 2) % scrSets.length] })));
// Outro: the scrapbook as floating black-and-white photos, then the title.
at(mT(247.5), tl.T.end, (d) => {
  const pages = readdirSync(ALBUM).filter((f) => /^\d\d_.*\.jpg$/.test(f)).slice(0, 10);
  const spots = [[120, 90, 520, -6], [1250, 70, 540, 5], [700, 40, 470, 2], [80, 600, 500, 4], [1300, 600, 520, -4], [690, 640, 480, -2], [420, 330, 430, 7], [1050, 340, 450, -7], [260, 70, 380, 3], [1500, 380, 380, -5]];
  const screens = pages.map((f, i) => ({ src: ALBUM + f, still: true, bw: true, x: spots[i][0], y: spots[i][1], w: spots[i][2], rot: spots[i][3], dx: (i % 2 ? -1 : 1) * 4, dy: -2, at: 0.2 + i * 1.05 }));
  const sf = screenFilters(screens, 1, d);
  const ins = [...VOID(d), ...sf.ins, "-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx/title_dark.png"];
  const g = [...sf.g]; let last = "[0:v]";
  screens.forEach((s, i) => { g.push(`${last}[s${i}]overlay=x='${s.x}+${s.dx}*t':y='${s.y}+${s.dy}*t'[b${i}]`); last = `[b${i}]`; });
  const ti = 1 + screens.length;
  g.push(`color=c=0xF7F6F2@0.0:s=1920x1080:r=${FPS},format=rgba,trim=duration=${f3(d)}[w0]`);
  g.push(`[w0]geq=r=247:g=246:b=242:a='255*clip((T-11.5)/1.2,0,0.82)'[veil]`);
  g.push(`${last}[veil]overlay[bv];[${ti}:v]format=rgba,fade=in:st=12.2:d=1.2:alpha=1[t];[bv][t]overlay,fade=out:st=${f3(d - 1.6)}:d=1.5:color=white[v]`);
  return { ins, g: g.join(";") };
});

// ---------- render ----------
const frameOf = (t) => Math.round(t * FPS);
const job = (i) => new Promise((res, rej) => {
  const s = segs[i], n = frameOf(s.t1) - frameOf(s.t0), d = n / FPS;
  const { ins, g } = s.make(d);
  const out = `seg/${String(i).padStart(3, "0")}.mp4`;
  execFile("ffmpeg", ["-loglevel", "error", "-y", ...ins, "-filter_complex", g, "-map", "[v]", "-frames:v", String(n), "-r", String(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", out], { maxBuffer: 1 << 26 }, (e, _o, err) => (e ? rej(new Error(`seg ${i}: ${err || e.message}`)) : res(console.log(`seg ${i} ok (${n} frames)`))));
});
process.on("uncaughtException", (e) => { console.error(String(e.stderr || "") || e.message); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error(String(e?.stderr || "") || e?.message); process.exit(1); });
writeFileSync("segs.json", JSON.stringify(segs.map((s, i) => ({ i, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3) }))));
makeScreens();
const fromArg = process.argv.find((a) => a.startsWith("from="));
const want = fromArg ? segs.map((_, i) => i).filter((i) => i >= +fromArg.slice(5)) : process.argv.slice(2).map(Number);
const joinAfter = !!fromArg || !want.length;
const list = want.length ? want : segs.map((_, i) => i);
console.log(`${segs.length} segments; rendering ${list.length}`);
let next = 0; const workers = Array.from({ length: 3 }, async () => { while (next < list.length) await job(list[next++]); });
await Promise.all(workers);
if (joinAfter) {
  writeFileSync("seg/list.txt", segs.map((_, i) => `file '${String(i).padStart(3, "0")}.mp4'`).join("\n"));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", "seg/list.txt", "-i", "master.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", "live_like_you_were_electric_v1.mp4"]);
  console.log("joined");
}
writeFileSync("segs.json", JSON.stringify(segs.map((s, i) => ({ i, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3) }))));
