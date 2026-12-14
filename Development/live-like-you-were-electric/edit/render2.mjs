// Music video v2: She's Electric and Live Like You Were Dying, intercut in six blocks.
// Oasis blocks: Harvard Square, airport and plane phone footage (lip-synced takes placed by their measured offsets),
// the program-feed composites, the rebuilt fish-on-the-dock shots, the scrapbook flip and the lightning chorus.
// McGraw blocks: the clean green-screen camera keyed into a white room with floating black-and-white screens,
// and the skydiving / Rocky Mountain / bull composites on those words.
// Usage: node render2.mjs [audio|segs|links|join|all] [segment numbers…]
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";

const FPS = 24, f3 = (x) => x.toFixed(3);
const DL = "C:/Users/avagi/Downloads/";
const B = DL + readdirSync(DL).find((f) => f.startsWith("hyper_b_")), C = DL + readdirSync(DL).find((f) => f.startsWith("hyper_c_")), D = DL + readdirSync(DL).find((f) => f.startsWith("hyper_d_"));
const ALBUM = "C:/Users/avagi/OneDrive/tdm155ai - ava giguere/Development/tdm155ai-week-5/tracker/album/final/";
const BD = (id) => `board/${readdirSync("board").find((f) => f.startsWith(id) && f.endsWith(".mp4"))}`;
const BDI = (id) => `board/${readdirSync("board").find((f) => f.startsWith(id) && f.endsWith(".jpg"))}`;
for (const d of ["seg2", "scr2", "gfx2"]) mkdirSync(d, { recursive: true });

// ---------- music ----------
const barO = 240 / 125.5, dO = (n) => 101.368 + n * barO;   // Oasis downbeats
const dM = (n) => 22.546 + 3 * n;                            // McGraw downbeats (80 BPM)
const SHIFT_O = 88.096;                                      // Oasis chorus 2 = chorus 1 + 88.096 s
const SYNC = { bO: 1510.14, cM1: 963.28, cM2: 1009.394, aFromD: 106.624 }; // camera time = song time + offset
// Phone takes: clip time = song time - offset (measured from the faint playback in each clip).
const PH = { cvs: ["37bf42", 11.76], joesA: ["0802a9", 15.14], life: ["b5d40b", 53.322], tstation: ["cdd5e0", 171.622 - SHIFT_O], clock: ["3385ce", 32.4] };

// Blocks: [song, from, to, …]; after each block a transition to the next song.
const blocks = [
  { song: "O", from: dO(-46), to: dO(-28) },
  { song: "M", from: dM(-2), to: dM(16), fadeIn: 1.5 },
  { song: "O", from: dO(-28), to: dO(0) },
  { song: "M", from: dM(16), to: dM(22), jumpTo: dM(22) + 80.996, jumpEnd: 187.542 },
  { song: "O", from: dO(14), to: dO(52) },
  { song: "M", from: 187.542, to: 257.5, fadeOut: 4 },
];
const TAPE = 1.0, HUSH = 0.5, RISER = 1.0, XF = 0.04;
// Output timing: each block's start, and a mapper from song time inside the block to output time.
let t = 0;
blocks.forEach((b, i) => {
  b.t0 = t;
  b.len = b.jumpTo ? (b.to - b.from) + (b.jumpEnd - b.jumpTo) - XF : b.to - b.from;
  t += b.len;
  b.out = (s) => (b.jumpTo && s >= b.jumpTo - 1e-6 ? b.t0 + (b.to - b.from) - XF + (s - b.jumpTo) : b.t0 + (s - b.from));
  if (i < blocks.length - 1) { b.trans = b.song === "O" ? "tape" : "riser"; b.transT = t; t += b.song === "O" ? TAPE + HUSH : RISER; }
});
const TOTAL = t;

// ---------- audio master ----------
function buildAudio() {
  const SR = 48000;
  const read = (f, g) => { const b = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-af", `volume=${g}dB`, "-f", "f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  const src = { O: read("song_O_48k.wav", -8.6), M: read("song_M_48k.wav", 4.7) };
  const out = new Float32Array(Math.ceil((TOTAL + 1) * SR) * 2);
  const put = (x, from, to, at, fi, fo) => { const a = Math.round(from * SR), n = Math.round((to - from) * SR), w = Math.round(at * SR); for (let i = 0; i < n; i++) { let g = 1; if (i < fi * SR) g = i / (fi * SR); if (n - i < fo * SR) g = Math.min(g, (n - i) / (fo * SR)); out[(w + i) * 2] += x[(a + i) * 2] * g; out[(w + i) * 2 + 1] += x[(a + i) * 2 + 1] * g; } };
  for (const b of blocks) {
    const x = src[b.song];
    if (b.jumpTo) { put(x, b.from, b.to, b.t0, 0.02, XF); put(x, b.jumpTo, b.jumpEnd, b.out(b.jumpTo), XF, b.trans === "riser" ? 0.15 : 0.02); }
    else put(x, b.from, b.to, b.t0, b.fadeIn || 0.02, b.fadeOut || (b.trans === "riser" ? 0.15 : 0.005));
    if (b.trans === "tape") { // Oasis slows to a stop, then silence
      const n = Math.round(TAPE * SR), w = Math.round(b.transT * SR); let pos = b.to * SR;
      for (let i = 0; i < n; i++) { const p = i / n; pos += Math.pow(1 - p, 1.6); const j = Math.floor(pos), f = pos - j, g = p > 0.75 ? (1 - p) / 0.25 : 1; for (let c = 0; c < 2; c++) out[(w + i) * 2 + c] += (x[j * 2 + c] * (1 - f) + x[(j + 1) * 2 + c] * f) * g; }
    }
    if (b.trans === "riser") { // electrical buzz sweeping up into the Oasis downbeat
      const n = Math.round(RISER * SR), w = Math.round(b.transT * SR); let lp = 0, bp = 0, ph = 0;
      for (let i = 0; i < n; i++) { const p = i / n, fc = 300 * Math.pow(20, p), k = 2 * Math.sin(Math.PI * fc / SR); const noise = Math.random() * 2 - 1; const hp = noise - lp - 0.8 * bp; bp += k * hp; lp += k * bp; ph += 2 * Math.PI * (60 + 60 * p) / SR; const buzz = Math.sign(Math.sin(ph)) * 0.15; const g = 0.05 + 0.45 * p * p; out[(w + i) * 2] += (bp * 0.6 + buzz) * g; out[(w + i) * 2 + 1] += (bp * 0.6 + buzz) * g; }
    }
  }
  for (let i = 0; i < out.length; i++) { const v = out[i]; out[i] = Math.abs(v) < 0.85 ? v : Math.sign(v) * (0.85 + 0.15 * Math.tanh((Math.abs(v) - 0.85) / 0.15)); }
  const n = Math.round(TOTAL * SR) * 2;
  writeFileSync("master2.f32", Buffer.from(out.buffer, 0, n * 4));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "master2.f32", "-c:a", "pcm_s24le", "master2.wav"]);
  console.log("audio", f3(TOTAL), "s");
}

// ---------- shot builders: (d, songStart) → { ins, g } ending in [v] ----------
const KEY = "chromakey=0x64B25A:0.06:0.03,despill=type=green:mix=0.5";
const PLATE = { x: 610, y: 0, w: 2380, h: 2100 };
const bCrop = (cx, cy, z) => { const w = Math.round(3840 / z), h = Math.round(2160 / z); return `crop=${w}:${h}:${Math.round(cx * 3840 - w / 2)}:${Math.round(cy * 2160 - h / 2)},scale=1920:1080`; };
const LOOK = { wide: "crop=3720:2092:60:40,scale=1920:1080", med: bCrop(0.535, 0.47, 1.45), close: bCrop(0.535, 0.36, 2.1), mont: bCrop(0.5, 0.5, 1.3), cliff: "crop=3240:1822:300:300,scale=1920:1080" };
const fade = (o) => `${o.fadeFromBlack ? ",fade=in:st=0:d=0.6" : ""}${o.flash ? ",fade=in:st=0:d=0.17:color=white" : ""}`;
const title = (ins, g, d, png) => { ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", png); const k = ins.filter((x) => x === "-i").length - 1; return `${g}[a];[${k}:v]format=rgba,fade=in:st=0.8:d=1.0:alpha=1,fade=out:st=${f3(d - 1.4)}:d=1.0:alpha=1[t];[a][t]overlay[v]`; };
const prog = (cam, look = "wide", o = {}) => (d) => { const ins = ["-ss", f3(cam), "-t", f3(d + 0.5), "-i", B]; const g = `[0:v]${LOOK[look]},setsar=1,fps=${FPS}${fade(o)}`; return o.title ? { ins, g: title(ins, g, d, o.title) } : { ins, g: g + "[v]" }; };
const progSync = (look, o = {}) => (d, s) => prog(s + (o.shift || 0) + SYNC.bO, look, o)(d);
const phone = (id, at, o = {}) => (d) => { const ins = ["-ss", f3(at), "-t", f3(d + 0.5), "-i", BD(id)]; const g = `[0:v]scale=${o.zoom ? `${Math.round(1920 * o.zoom)}:${Math.round(1080 * o.zoom)},crop=1920:1080` : "1920:1080"},setsar=1,fps=${FPS},eq=saturation=1.12:contrast=1.04${fade(o)}`; return o.title ? { ins, g: title(ins, g, d, o.title) } : { ins, g: g + "[v]" }; };
const phoneSync = (name, o = {}) => (d, s) => phone(PH[name][0], s - PH[name][1], o)(d);
const vert = (id, at, o = {}) => (d) => ({ ins: ["-ss", f3(at), "-t", f3(d + 0.5), "-i", BD(id)],
  g: `[0:v]fps=${FPS},split[a][b];[a]scale=1920:-2,crop=1920:1080,boxblur=28:2,eq=brightness=-0.12:saturation=1.1[bg];[b]scale=-2:1080,eq=saturation=1.12[fg];[bg][fg]overlay=(W-w)/2:0,setsar=1${fade(o)}[v]` });
const tri = (clips, o = {}) => (d) => { const ins = []; clips.forEach(([id, at]) => ins.push("-ss", f3(at), "-t", f3(d + 0.5), "-i", BD(id))); return { ins, g: `${clips.map((_, i) => `[${i}:v]fps=${FPS},scale=640:-2,crop=640:1080,eq=saturation=1.12[p${i}]`).join(";")};[p0][p1][p2]hstack=3,setsar=1${fade(o)}[v]` }; };
const still = (img, o = {}) => (d) => { const n = Math.round(d * FPS) + 12; return { ins: ["-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", img], g: `[0:v]scale=2400:-2,crop=2400:1350,zoompan=z='1+0.06*on/${n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS},setsar=1${fade(o)}[v]` }; };
// The fish: the clean dock photo with the clean camera keyed in, standing on the dock.
const fish = (dt, o = {}) => (d) => ({ ins: ["-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx2/dock.png", "-ss", f3(dt), "-t", f3(d + 0.5), "-i", D],
  g: `[1:v]crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y},${KEY},scale=${o.w || 980}:-2,fps=${FPS}[p];[0:v][p]overlay=x=${o.x ?? 560}:y=${o.y ?? 60},setsar=1${fade(o)}[v]` });
// Scrapbook flip: one page per bar, covering each other like turned pages.
const flip = (pages) => (d) => {
  const per = d / pages.length, ins = [];
  pages.forEach((p) => ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(per + 0.6), "-i", p));
  const g = pages.map((_, i) => `[${i}:v]split[x${i}][y${i}];[x${i}]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30:2,eq=brightness=-0.1[bg${i}];[y${i}]scale=1340:1072[fg${i}];[bg${i}][fg${i}]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=${FPS},format=yuv420p[q${i}]`);
  let last = "[q0]";
  for (let i = 1; i < pages.length; i++) { const lab = i === pages.length - 1 ? "[v]" : `[c${i}]`; g.push(`${last}[q${i}]xfade=transition=coverleft:duration=0.3:offset=${f3(i * per - 0.3)}${lab}`); last = lab; }
  return { ins, g: g.join(";") };
};
// White room (McGraw): floating black-and-white screens and the keyed performer.
const VOID = (d) => ["-f", "lavfi", "-t", f3(d + 0.5), "-i", `color=c=0xF7F6F2:s=1920x1080:r=${FPS},vignette=angle=PI/4.2`];
function track(cam, two) {
  const W = 238, H = 210, raw = execFileSync("ffmpeg", ["-loglevel", "error", "-ss", f3(cam), "-i", C, "-frames:v", "1", "-vf", `crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y},scale=${W}:${H},chromakey=0x64B25A:0.06:0.03,format=yuva420p,alphaextract,format=gray`, "-f", "rawvideo", "-"]);
  const cols = []; for (let x = 0; x < W; x++) { let n = 0; for (let y = 20; y < 130; y++) if (raw[y * W + x] > 160) n++; if (n >= 4) cols.push(x); }
  if (!cols.length) return null;
  const x0 = cols[0], x1 = cols.at(-1); let top = H; for (const x of cols) for (let y = 0; y < top; y++) if (raw[y * W + x] > 160) { top = y; break; }
  const s = PLATE.w / W; let w = Math.round(two ? Math.max(2300, (x1 - x0) * s + 900) : 2000); w = Math.min(w, PLATE.w); const h = Math.round(w * 9 / 16);
  const cx = PLATE.x + ((x0 + x1) / 2) * s;
  return { x: Math.round(Math.min(Math.max(cx - w / 2, PLATE.x), PLATE.x + PLATE.w - w)), y: Math.round(Math.min(Math.max(top * s - 110, 0), PLATE.h - h)), w, h };
}
const room = (offKey, o = {}) => (d, s) => {
  const cam = s + SYNC[offKey], screens = o.screens || [];
  const ins = [...VOID(d)], g = [];
  screens.forEach((sc, i) => {
    if (sc.still) ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", sc.src); else ins.push("-stream_loop", "-1", "-t", f3(d + 0.5), "-i", sc.src);
    const r = `${sc.rot}*PI/180`;
    g.push(`[${1 + i}:v]scale=${sc.w}:-2,hue=s=0,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate=a=${r}:c=none:ow=rotw(${r}):oh=roth(${r}),fade=in:st=${sc.at || 0}:d=0.7:alpha=1[s${i}]`);
  });
  const pi = 1 + screens.length; ins.push("-ss", f3(cam), "-t", f3(d + 0.5), "-i", C);
  let last = "[0:v]"; screens.forEach((sc, i) => { g.push(`${last}[s${i}]overlay=x='${sc.x}+${sc.dx || 0}*t':y='${sc.y}+${sc.dy || 0}*t'[b${i}]`); last = `[b${i}]`; });
  let crop = `crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y}`, ow = Math.round(1224 * (o.scale || 1)), oh = Math.round(1080 * (o.scale || 1)), ox = Math.round((1920 - ow) / 2 + (o.dx || 0)), oy = 1080 - oh;
  if (o.med) { const r = track(cam + d / 2, o.two); if (r) { crop = `crop=${r.w}:${r.h}:${r.x}:${r.y}`; ow = 1920; oh = 1080; ox = 0; oy = 0; } }
  g.push(`[${pi}:v]${crop},${KEY},scale=${ow}:${oh},setsar=1,fps=${FPS},format=yuva420p${o.fadePlate ? `,fade=in:st=0:d=${o.fadePlate}:alpha=1` : ""}[p]`);
  g.push(`${last}[p]overlay=x=${ox}:y=${oy}[v]`);
  return { ins, g: g.join(";") };
};
const med = (k, two) => room(k, { med: true, two });

// ---------- floating-screen sources (black and white comes later, in the room filter) ----------
const SCR = { light: ["B", 1641], mount: ["B", 470], sky2: ["B", 536, 3.5], bull: ["B", 1392], climb: ["B", 1782], laser: ["B", 2960], skyd: ["B", 288], joes: ["P", "0802a9", 9.8], cvs: ["P", "37bf42", 13], clock: ["P", "3385ce", 4.2, 2.2], tst: ["P", "cdd5e0", 0.5], tree: ["P", "dab941", 1], skip: ["P", "8fc1ef", 0.5], store: ["P", "9d1f4b", 0.2, 2.8], air: ["V", "d6cafc", 0], hacky: ["V", "c567a0", 2], plane: ["V", "99e96d", 8], dance: ["V", "cb49b8", 3] };
function makeScreens() {
  for (const [k, [kind, a, b, c]] of Object.entries(SCR)) {
    const out = `scr2/${k}.mp4`; if (existsSync(out)) continue;
    const args = kind === "B" ? ["-ss", String(a), "-t", String(b || 8), "-i", B, "-vf", "crop=3720:2092:60:40,scale=960:540"]
      : kind === "P" ? ["-ss", String(b), "-t", String(c || 6), "-i", BD(a), "-vf", "scale=960:540"]
        : ["-ss", String(b), "-t", "6", "-i", BD(a), "-vf", "crop=720:405:0:437,scale=960:540"];
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args, "-an", "-r", String(FPS), "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p", out]);
  }
}
const S = (k, o) => ({ src: `scr2/${k}.mp4`, ...o });
const L = (k, o = {}) => S(k, { x: 90, y: 200, w: 560, rot: -5, dx: 6, dy: -2, ...o }), R = (k, o = {}) => S(k, { x: 1290, y: 160, w: 520, rot: 4, dx: -5, dy: 3, ...o }), Lo = (k, o = {}) => S(k, { x: 1330, y: 640, w: 430, rot: -3, dx: -4, dy: -3, ...o }), UL = (k, o = {}) => S(k, { x: 120, y: 620, w: 420, rot: 3, dx: 4, dy: -3, ...o });
const freezeScr = (i) => ({ src: `gfx2/freeze${i}.png`, still: true, x: 150, y: 230, w: 840, rot: 0, dx: 3, dy: -1 });

// ---------- the edit: [song start, song end, builder] per block ----------
const PAGES = ["01_where-it-all-started", "02_dressed-for-the-occasion", "03_silly-since-day-one", "04_looking-back", "05_the-early-years", "06_best-friends", "08_lets-go-on-an-adventure", "09_our-harvard-stories"].map((p) => `${ALBUM}${p}.png`);
const o = (n) => dO(n), half = barO / 2;
const shots = [
  // 1 · She's Electric: intro and verse 1, Harvard Square
  [0, [[o(-46), o(-42), phone("9f0bf3", 0.2, { title: "gfx/title.png", fadeFromBlack: true })],
    [o(-42), o(-40), phoneSync("joesA", { flash: true })],
    [o(-40), o(-40) + half, phoneSync("cvs")], [o(-40) + half, o(-39) + half, phoneSync("joesA")], [o(-39) + half, o(-38), phoneSync("cvs")],
    [o(-38), o(-37), phone("721720", 17.4)],
    [o(-37), o(-35), phone("8fc1ef", 0.5)],
    [o(-35), o(-33), phoneSync("clock")],
    [o(-33), o(-32), phone("0f846a", 0.3)], [o(-32), o(-31), phone("9d1f4b", 0.6)],
    [o(-31), o(-29), phone("dab941", 1)],
    [o(-29), o(-28), phone("db528d", 1.2)]]],
  // 2 · Live Like You Were Dying: verse 1 in the white room, then the bucket list on the words
  [1, [[dM(-2), dM(0), room("cM1", { screens: [freezeScr(0)], dx: 330, scale: 0.92, fadePlate: 2 })],
    [dM(0), dM(2), med("cM1")],
    [dM(2), dM(4), room("cM1", { screens: [L("joes"), R("cvs", { at: 1.5 })] })],
    [dM(4), dM(6), med("cM1")],
    [dM(6), dM(8), room("cM1", { screens: [R("air"), Lo("clock", { at: 1.5 })] })],
    [dM(8), dM(10), med("cM1")],
    [dM(10), dM(12), room("cM1", { screens: [L("tst"), R("tree", { at: 1.2 })] })],
    [dM(12), 64.0, med("cM1")],
    [64.0, 66.0, prog(284.0, "wide", { flash: true })],
    [66.0, 67.55, prog(430.0, "wide")],
    [67.55, dM(16), prog(1388.0, "wide")]]],
  // 3 · She's Electric: pre-chorus and chorus 1, airport and plane, lip-sync takes, lightning on the hook
  [2, [[o(-28), o(-26), vert("5682c7", 0.2, { flash: true })],
    [o(-26), PH.life[1], phone("e5bf4f", 0.4)],
    [PH.life[1], o(-20), phoneSync("life")],
    [o(-20), o(-18), tri([["d6cafc", 0.5], ["aacf16", 0.5], ["1af545", 0]])],
    [o(-18), o(-16), vert("b1ef04", 1)],
    [o(-16), o(-14), vert("4e14cb", 5)],
    [o(-14), o(-12), vert("99e96d", 8)],
    [o(-12), o(-11), still(BDI("cf13ac"))], [o(-11), o(-10), still(BDI("be2bf4"))],
    [o(-10), o(-9), vert("cb49b8", 3)],
    [o(-9), o(-5), phoneSync("tstation")],
    [o(-5), o(-3), progSync("wide", { shift: SHIFT_O, flash: true })],
    [o(-3), o(-1), progSync("med", { shift: SHIFT_O })],
    [o(-1), o(0), progSync("close", { shift: SHIFT_O })]]],
  // 4 · Live Like You Were Dying: chorus 1 continues, jump, chorus 2 ending (black dress)
  [3, [[dM(16), dM(18), room("cM1", { screens: [freezeScr(2), R("hacky", { at: 1.5 })] })],
    [dM(18), dM(20), med("cM1")],
    [dM(20), dM(22), room("cM1", { screens: [L("plane"), R("dance", { at: 1.2 })] })],
    [dM(22) + 80.996, dM(22) + 86.996, room("cM2", { screens: [L("light"), R("joes", { at: 1 })] })],
    [dM(22) + 86.996, dM(22) + 92.996, med("cM2")],
    [dM(22) + 92.996, 187.542, room("cM2", { screens: [R("climb"), Lo("skip", { at: 1.5 })] })]]],
  // 5 · She's Electric: verse 2 scrapbook, the fish, chorus 2 lightning lip-sync
  [4, [[o(14), o(22), flip(PAGES)],
    [o(22), o(24), fish(139.4, { flash: true })],
    [o(24), o(26), fish(43.6, { x: 520, y: 120 })],
    [o(26), o(27), prog(1782, "wide")], [o(27), o(28), prog(1892, "cliff")],
    [o(28), o(30), fish(144.2)],
    [o(30), o(32), prog(2970, "wide")],
    ...["wide", "med", "wide", "close", "wide", "med", "close", "wide", "med", "wide"].map((m, i) => [o(32 + 2 * i), o(34 + 2 * i), progSync(m, { flash: i % 2 === 0 })])]],
  // 6 · Live Like You Were Dying: final chorus with both of you, bucket list again, the scrapbook collage
  [5, [[187.542, 193.542, room("cM2", { screens: [freezeScr(4), R("laser", { at: 1.2 })] })],
    [193.542, 196.0, med("cM2")],
    [196.0, 198.0, prog(306.0, "wide", { flash: true })],
    [198.0, 199.6, prog(528.5, "wide")],
    [199.6, 202.6, prog(1408.0, "wide")],
    [202.6, 208.542, room("cM2", { screens: [L("sky2"), R("bull", { at: 1.2 })] })],
    [208.542, 214.542, med("cM2", true)],
    [214.542, 220.542, room("cM2", { screens: [R("mount"), UL("air", { at: 1.5 })] })],
    [220.542, 226.542, med("cM2", true)],
    [226.542, 232.542, room("cM2", { screens: [L("cvs"), R("tst", { at: 1.2 })] })],
    [232.542, 238.542, med("cM2", true)],
    [238.542, 247.5, room("cM2", { screens: [L("skyd"), R("joes", { at: 1.5 }), Lo("hacky", { at: 3 })] })],
    [247.5, 257.5, null]]],
];
// Flatten to segments with output times.
const segs = [];
for (const [bi, list] of shots) { const b = blocks[bi]; for (const [s0, s1, make] of list) segs.push({ t0: b.out(s0), t1: b.out(s1), s0, make, block: bi }); }
segs.at(-1).make = outro;
function outro(d) {
  const pages = readdirSync(ALBUM + "web/").filter((f) => /^\d\d_.*\.jpg$/.test(f)).slice(0, 10);
  const spots = [[120, 90, 520, -6], [1250, 70, 540, 5], [700, 40, 470, 2], [80, 600, 500, 4], [1300, 600, 520, -4], [690, 640, 480, -2], [420, 330, 430, 7], [1050, 340, 450, -7], [260, 70, 380, 3], [1500, 380, 380, -5]];
  const ins = [...VOID(d)], g = []; let last = "[0:v]";
  pages.forEach((f, i) => { ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", ALBUM + "web/" + f); const r = `${spots[i][3]}*PI/180`; g.push(`[${1 + i}:v]scale=${spots[i][2]}:-2,hue=s=0,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate=a=${r}:c=none:ow=rotw(${r}):oh=roth(${r}),fade=in:st=${f3(0.2 + i * 0.5)}:d=0.6:alpha=1[s${i}]`); g.push(`${last}[s${i}]overlay=x='${spots[i][0]}+${i % 2 ? -4 : 4}*t':y='${spots[i][1]}-2*t'[b${i}]`); last = `[b${i}]`; });
  const ti = 1 + pages.length; ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx/title_dark.png");
  g.push(`color=c=0xF7F6F2:s=1920x1080:r=${FPS},format=rgba,geq=r=247:g=246:b=242:a='255*clip((T-5.6)/1.0,0,0.82)'[veil]`);
  g.push(`${last}[veil]overlay=shortest=1[bv];[${ti}:v]format=rgba,fade=in:st=6.0:d=1.0:alpha=1[t];[bv][t]overlay,fade=out:st=${f3(d - 1.5)}:d=1.4:color=white[v]`);
  return { ins, g: g.join(";") };
}
// Transition segments, built from the last frame of the block before.
const links = blocks.slice(0, -1).map((b, i) => ({ t0: b.transT, t1: b.transT + (b.trans === "tape" ? TAPE + HUSH : RISER), kind: b.trans, after: segs.filter((s) => s.block === i).length - 1 + segs.findIndex((s) => s.block === i), i }));
const scr0 = { x: 150, y: 230, w: 840 };
function linkJob(L) {
  const prev = `seg2/${String(L.after).padStart(3, "0")}.mp4`, png = `gfx2/freeze${L.i}.png`;
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-sseof", "-0.1", "-i", prev, "-frames:v", "1", "-update", "1", png]);
  const d = (frameOf(L.t1) - frameOf(L.t0)) / FPS;
  if (L.kind === "tape") {
    const p = `clip((t-0.85)/0.6,0,1)`, e = `(${p})*(${p})*(3-2*(${p}))`;
    return { ins: [...VOID(d), "-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", png], g: `[1:v]hue=s='max(0,1-t/0.9)',scale=w='1920-(1920-${scr0.w})*${e}':h=-2:eval=frame,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED:eval=frame[f];[0:v][f]overlay=x='(W-w)/2+(${scr0.x + (scr0.w + 18) / 2}-W/2)*${e}':y='(H-h)/2+(${scr0.y + Math.round((scr0.w * 9) / 16 + 18) / 2}-H/2)*${e}':eval=frame[v]` };
  }
  return { ins: ["-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", png], g: `[0:v]fps=${FPS},eq=brightness='0.25*sin(t*47)*sin(t*13)':eval=frame,noise=alls=24:allf=t,fade=out:st=${f3(d - 0.35)}:d=0.35:color=white,setsar=1[v]` };
}

// ---------- render ----------
const frameOf = (x) => Math.round(x * FPS);
const run = (name, built, n) => new Promise((res, rej) => execFile("ffmpeg", ["-loglevel", "error", "-y", ...built.ins, "-filter_complex", built.g, "-map", "[v]", "-frames:v", String(n), "-r", String(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", name], { maxBuffer: 1 << 26 }, (e, _o, err) => (e ? rej(new Error(`${name}: ${err || e.message}`)) : res(console.log(`${name} ok (${n})`)))));
async function pool(jobs, k = 3) { let i = 0; await Promise.all(Array.from({ length: k }, async () => { while (i < jobs.length) await jobs[i++](); })); }
process.on("unhandledRejection", (e) => { console.error(String(e?.stderr || "") || e?.message); process.exit(1); });
writeFileSync("segs2.json", JSON.stringify({ total: TOTAL, blocks: blocks.map((b) => ({ song: b.song, t0: +b.t0.toFixed(3), len: +b.len.toFixed(3), trans: b.trans })), segs: segs.map((s, i) => ({ i, block: s.block, s0: +s.s0.toFixed(3), t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3) })), links: links.map((l) => ({ t0: +l.t0.toFixed(3), kind: l.kind, after: l.after })) }, null, 1));
const [mode = "all", ...nums] = process.argv.slice(2);
if (mode === "audio" || mode === "all") buildAudio();
if (mode === "segs" || mode === "all") {
  makeScreens();
  const want = nums.length ? nums.map(Number) : segs.map((_, i) => i);
  const job = (i) => () => { const s = segs[i], n = frameOf(s.t1) - frameOf(s.t0); return run(`seg2/${String(i).padStart(3, "0")}.mp4`, s.make(n / FPS, s.s0), n); };
  // Oasis blocks first: each McGraw block opens on the frozen last frame of the Oasis block before it.
  await pool(want.filter((i) => blocks[segs[i].block].song === "O").map(job));
  for (const L of links) if (L.kind === "tape" && existsSync(`seg2/${String(L.after).padStart(3, "0")}.mp4`)) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-sseof", "-0.1", "-i", `seg2/${String(L.after).padStart(3, "0")}.mp4`, "-frames:v", "1", "-update", "1", `gfx2/freeze${L.i}.png`]);
  await pool(want.filter((i) => blocks[segs[i].block].song === "M").map(job));
}
if (mode === "links" || mode === "all") await pool(links.map((L) => () => run(`seg2/L${L.i}.mp4`, linkJob(L), frameOf(L.t1) - frameOf(L.t0))));
if (mode === "join" || mode === "all") {
  const order = []; segs.forEach((s, i) => { order.push(`${String(i).padStart(3, "0")}.mp4`); const L = links.find((l) => l.after === i); if (L) order.push(`L${L.i}.mp4`); });
  writeFileSync("seg2/list.txt", order.map((f) => `file '${f}'`).join("\n"));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", "seg2/list.txt", "-i", "master2.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", "live_like_you_were_electric_v2.mp4"]);
  console.log("joined", f3(TOTAL));
}
