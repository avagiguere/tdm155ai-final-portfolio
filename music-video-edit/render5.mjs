// Music video v3: She's Electric and Live Like You Were Dying, intercut in six blocks joined by smooth mixes
// (a few seconds where one song filters down and fades while the other opens up, and the picture dissolves).
// Oasis blocks: Harvard Square, airport and plane phone footage (lip-synced takes placed by their measured offsets),
// the program-feed composites, the fish on the dock, the scrapbook flip and the lightning chorus.
// McGraw blocks: the clean green-screen camera keyed into a white room with floating black-and-white screens,
// the x-ray hands, and the skydiving / Rocky Mountain / bull composites held for each line.
// Captions: lines typed into lyrics.json are drawn at the bottom in each song's style.
// Usage: node render3.mjs [audio|segs|mix|join|captions|all] [segment numbers…]
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const FPS = 24, f3 = (x) => x.toFixed(3);
const DL = "C:/Users/avagi/Downloads/";
const B = DL + readdirSync(DL).find((f) => f.startsWith("hyper_b_")), C = DL + readdirSync(DL).find((f) => f.startsWith("hyper_c_")), D = DL + readdirSync(DL).find((f) => f.startsWith("hyper_d_"));
const ALBUM = "C:/Users/avagi/OneDrive/tdm155ai - ava giguere/Development/tdm155ai-week-5/tracker/album/final/";
const BD = (id) => `board/${readdirSync("board").find((f) => f.startsWith(id) && f.endsWith(".mp4"))}`;
for (const d of ["seg3", "scr2", "gfx2", "cap"]) mkdirSync(d, { recursive: true });

// ---------- music ----------
const barO = 240 / 125.5, dO = (n) => 101.368 + n * barO;   // Oasis downbeats
const dM = (n) => 22.546 + 3 * n;                            // McGraw downbeats (80 BPM)
const SHIFT_O = 88.096;                                      // Oasis chorus 2 = chorus 1 + 88.096 s
const SYNC = { bO: 1510.14, cM1: 963.28, cM2: 1009.394 };    // camera time = song time + offset
// Phone takes: clip time = song time - offset (measured from the faint playback in each clip).
const PH = { cvs: ["37bf42", 11.76], life: ["b5d40b", 53.322], tstation: ["cdd5e0", 171.622 - SHIFT_O], clock: ["3385ce", 32.4] };
// McGraw lines placed from the vocals: chorus 1 and the final chorus (132 s later).
const CH1 = { sky: 63.9, rocky: 67.0, bull: 70.0 }, CH3 = { sky: 195.9, rocky: 199.0, bull: 202.0 };

const blocks = [
  { song: "O", from: dO(-46), to: dO(-28) },
  { song: "M", from: dM(-2), to: dM(18) },
  { song: "O", from: dO(-28), to: dO(0) },
  { song: "M", from: dM(18), to: dM(22), jumpTo: dM(22) + 80.996, jumpEnd: 187.542 },
  { song: "O", from: dO(14), to: dO(52) },
  { song: "M", from: 187.542, to: 257.5, fadeOut: 4 },
];
const MIX = 3.0, XF = 0.04; // song-to-song mix length; crossfade inside the McGraw jump
let t = 0;
blocks.forEach((b, i) => {
  b.t0 = t;
  b.len = b.jumpTo ? (b.to - b.from) + (b.jumpEnd - b.jumpTo) - XF : b.to - b.from;
  b.out = (s) => (b.jumpTo && s >= b.jumpTo - 1e-6 ? b.t0 + (b.to - b.from) - XF + (s - b.jumpTo) : b.t0 + (s - b.from));
  b.toSong = (o) => (b.jumpTo && o >= b.t0 + (b.to - b.from) - XF ? b.jumpTo + (o - (b.t0 + (b.to - b.from) - XF)) : b.from + (o - b.t0));
  t += b.len;
  if (i < blocks.length - 1) { b.mixT = t; t += MIX; }
});
const TOTAL = t;

// ---------- audio master ----------
function buildAudio() {
  const SR = 48000;
  const read = (f, g) => { const b = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-af", `volume=${g}dB`, "-f", "f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  const src = { O: read("song_O_48k.wav", -8.6), M: read("song_M_48k.wav", 4.7) };
  const out = new Float32Array(Math.ceil((TOTAL + 1) * SR) * 2);
  const put = (x, from, to, at, fi, fo) => { const a = Math.round(from * SR), n = Math.round((to - from) * SR), w = Math.round(at * SR); for (let i = 0; i < n; i++) { let g = 1; if (i < fi * SR) g = i / (fi * SR); if (n - i < fo * SR) g = Math.min(g, (n - i) / (fo * SR)); out[(w + i) * 2] += x[(a + i) * 2] * g; out[(w + i) * 2 + 1] += x[(a + i) * 2 + 1] * g; } };
  // A mix: the outgoing song keeps playing past its block with a closing low-pass, the incoming one starts early through an opening high-pass.
  const mixOut = (x, from, at) => { const n = Math.round(MIX * SR), a = Math.round(from * SR), w = Math.round(at * SR), st = [0, 0]; for (let i = 0; i < n; i++) { const p = i / n, fc = 16000 * Math.pow(250 / 16000, p), k = 1 - Math.exp(-2 * Math.PI * fc / SR), g = Math.cos(p * Math.PI / 2); for (let c = 0; c < 2; c++) { st[c] += k * (x[(a + i) * 2 + c] - st[c]); out[(w + i) * 2 + c] += st[c] * g; } } };
  const mixIn = (x, from, at) => { const n = Math.round(MIX * SR), a = Math.round((from - MIX) * SR), w = Math.round(at * SR), st = [0, 0]; for (let i = 0; i < n; i++) { const p = i / n, fc = 1200 * Math.pow(20 / 1200, p), k = 1 - Math.exp(-2 * Math.PI * fc / SR), g = Math.sin(p * Math.PI / 2); for (let c = 0; c < 2; c++) { const v = x[(a + i) * 2 + c]; st[c] += k * (v - st[c]); out[(w + i) * 2 + c] += (v - st[c] * (1 - p)) * g; } } };
  const mixRewind = (x, from, at) => { const n = Math.round(MIX * SR), w = Math.round(at * SR); let pos = from * SR; for (let i = 0; i < n; i++) { const p = i / n, rate = 1 + 2.5 * p; pos -= rate; const j = Math.floor(pos), f = pos - j, g = Math.cos(p * Math.PI / 2) * 0.9; for (let c = 0; c < 2; c++) out[(w + i) * 2 + c] += (x[j * 2 + c] * (1 - f) + x[(j + 1) * 2 + c] * f) * g; } };
  blocks.forEach((b, i) => {
    const x = src[b.song];
    if (b.jumpTo) { put(x, b.from, b.to, b.t0, 0.005, XF); put(x, b.jumpTo, b.jumpEnd, b.out(b.jumpTo), XF, 0.005); }
    else put(x, b.from, b.to, b.t0, 0.005, b.fadeOut || 0.005);
    if (b.mixT !== undefined) { (i === 4 ? mixRewind : mixOut)(x, b.jumpTo ? b.jumpEnd : b.to, b.mixT); mixIn(src[blocks[i + 1].song], blocks[i + 1].from, b.mixT); }
  });
  for (let i = 0; i < out.length; i++) { const v = out[i]; out[i] = Math.abs(v) < 0.85 ? v : Math.sign(v) * (0.85 + 0.15 * Math.tanh((Math.abs(v) - 0.85) / 0.15)); }
  writeFileSync("master5.f32", Buffer.from(out.buffer, 0, Math.round(TOTAL * SR) * 8));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "master5.f32", "-c:a", "pcm_s24le", "master5.wav"]);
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
const phone = (id, at, o = {}) => (d) => {
  const ins = ["-ss", f3(Math.max(0, at)), "-t", f3(d + 6), "-i", BD(id)];
  // o.ramp = [clip seconds into the shot where slow motion starts, stretch factor]
  const ramp = o.ramp ? `,setpts='if(lt(T,${o.ramp[0]}),T,${o.ramp[0]}+(T-${o.ramp[0]})*${o.ramp[1]})/TB',minterpolate=fps=${FPS}:mi_mode=blend` : `,fps=${FPS}`;
  const g = `[0:v]setpts=PTS-STARTPTS${ramp},scale=${o.zoom ? `${Math.round(1920 * o.zoom)}:${Math.round(1080 * o.zoom)},crop=1920:1080` : "1920:1080"},setsar=1,eq=saturation=1.12:contrast=1.04${fade(o)}`;
  return o.title ? { ins, g: title(ins, g, d, o.title) } : { ins, g: g + "[v]" };
};
const phoneSync = (name, o = {}) => (d, s) => phone(PH[name][0], s - PH[name][1], o)(d);
const vert = (id, at, o = {}) => (d) => ({ ins: ["-ss", f3(at), "-t", f3(d + 0.5), "-i", BD(id)],
  g: `[0:v]fps=${FPS},split[a][b];[a]scale=1920:-2,crop=1920:1080,boxblur=28:2,eq=brightness=-0.12:saturation=1.1[bg];[b]scale=-2:1080,eq=saturation=1.12[fg];[bg][fg]overlay=(W-w)/2:0,setsar=1${fade(o)}[v]` });
const tri = (clips, o = {}) => (d) => { const ins = []; clips.forEach(([id, at]) => ins.push("-ss", f3(at), "-t", f3(d + 0.5), "-i", BD(id))); return { ins, g: `${clips.map((_, i) => `[${i}:v]fps=${FPS},scale=640:-2,crop=640:1080,eq=saturation=1.12[p${i}]`).join(";")};[p0][p1][p2]hstack=3,setsar=1${fade(o)}[v]` }; };
const fish = (dt, o = {}) => (d) => ({ ins: ["-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx2/dock.png", "-ss", f3(dt), "-t", f3(d + 0.5), "-i", D],
  g: `[1:v]crop=${PLATE.w}:${PLATE.h}:${PLATE.x}:${PLATE.y},${KEY},scale=${o.w || 980}:-2,fps=${FPS}[p];[0:v][p]overlay=x=${o.x ?? 560}:y=${o.y ?? 60},setsar=1${fade(o)}[v]` });
// Scrapbook flip: one page per bar; any extra length (a mix lead-in) goes to the first page.
const flip = (pages, per) => (d) => {
  const lead = d - pages.length * per, ins = [];
  pages.forEach((p, i) => ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(per + 0.6 + (i ? 0 : lead)), "-i", p));
  const g = pages.map((_, i) => `[${i}:v]split[x${i}][y${i}];[x${i}]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30:2,eq=brightness=-0.1[bg${i}];[y${i}]scale=1340:1072[fg${i}];[bg${i}][fg${i}]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=${FPS},format=yuv420p[q${i}]`);
  let last = "[q0]";
  for (let i = 1; i < pages.length; i++) { const lab = i === pages.length - 1 ? "[v]" : `[c${i}]`; g.push(`${last}[q${i}]xfade=transition=coverleft:duration=0.3:offset=${f3(lead + i * per - 0.3)}${lab}`); last = lab; }
  return { ins, g: g.join(";") };
};
// White room (McGraw).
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
    g.push(`[${1 + i}:v]scale=${sc.w}:-2,${sc.color ? "eq=saturation=1.15:contrast=1.04," : "hue=s=0,"}format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate=a=${r}:c=none:ow=rotw(${r}):oh=roth(${r}),fade=in:st=${sc.at || 0}:d=0.7:alpha=1[s${i}]`);
  });
  const pi = 1 + screens.length; ins.push("-ss", f3(cam), "-t", f3(d + 0.5), "-i", C);
  let last = "[0:v]"; screens.forEach((sc, i) => { g.push(`${last}[s${i}]overlay=x='${sc.x}+${sc.dx || 0}*t':y='${sc.y}+${sc.dy || 0}*t'[b${i}]`); last = `[b${i}]`; });
  let r = { x: PLATE.x, y: PLATE.y, w: PLATE.w, h: PLATE.h }, ow = Math.round(1224 * (o.scale || 1)), oh = Math.round(1080 * (o.scale || 1)), ox = Math.round((1920 - ow) / 2 + (o.dx || 0)), oy = 1080 - oh;
  if (o.med) { const tr = track(cam + Math.min(d / 2, 1.5), o.two); if (tr) { r = tr; ow = 1920; oh = 1080; ox = 0; oy = 0; } }
  g.push(`[${pi}:v]crop=${r.w}:${r.h}:${r.x}:${r.y},${KEY},scale=${ow}:${oh},setsar=1,fps=${FPS},format=yuva420p${o.fadePlate ? `,fade=in:st=0:d=${o.fadePlate}:alpha=1` : ""}${o.xray ? ",split[p][px]" : "[p]"}`);
  if (!o.xray) { g.push(`${last}[p]overlay=x=${ox}:y=${oy}[v]`); return { ins, g: g.join(";") }; }
  // X-ray hands: a dark film patch and a glowing negative of the hands, inside a soft ellipse, faded in and out on the line.
  const { at, until, box } = o.xray; // box in 4K camera coordinates
  const sx = ow / r.w, cx = ((box[0] + box[2]) / 2 - r.x) * sx + ox, cy = ((box[1] + box[3]) / 2 - r.y) * sx + oy, rx = (box[2] - box[0]) / 2 * sx, ry = (box[3] - box[1]) / 2 * sx;
  const mask = `clip((1-hypot((X-${f3(cx)})/${f3(rx)},(Y-${f3(cy)})/${f3(ry)}))*5,0,1)`;
  g.push(`${last}[p]overlay=x=${ox}:y=${oy}[base]`);
  g.push(`color=c=0x0a1828:s=1920x1080:r=${FPS},format=rgba,geq=r=10:g=24:b=40:a='235*${mask}',trim=duration=${f3(d)},fade=in:st=${f3(at)}:d=0.25:alpha=1,fade=out:st=${f3(until)}:d=0.35:alpha=1[film]`);
  g.push(`[px]format=rgba,hue=s=0,negate,colorchannelmixer=rr=0.55:gg=0.85:bb=1.0,eq=contrast=1.6:brightness=0.05,pad=1920:1080:${ox}:${oy}:color=black@0,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*${mask}',fade=in:st=${f3(at)}:d=0.25:alpha=1,fade=out:st=${f3(until)}:d=0.35:alpha=1[bones]`);
  g.push(`[base][film]overlay[bf];[bf][bones]overlay=x=0:y=0[v]`);
  return { ins, g: g.join(";") };
};
const med = (k, two) => room(k, { med: true, two });

// ---------- effects, added to a shot's picture ----------
// Beat effects are placed in song time so they land on the music (Oasis beats every 60/125.5 s from 101.368).
const BEAT = 60 / 125.5, ph = (s, step) => f3((((s - 101.368) % step) + step * 100) % step);
const fx = (make, opts) => (d, s) => {
  const b = make(d, s), parts = [];
  if (opts.punch) parts.push(`zoompan=z='1+${opts.punch}*exp(-mod(it+${ph(s, BEAT)},${f3(BEAT)})/0.11)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS}`);
  if (opts.push) parts.push(`zoompan=z='1+${opts.push}*it/${f3(d)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS}`);
  if (opts.hits) { const step = barO * opts.hits; parts.push(`eq=brightness='0.30*exp(-mod(t+${ph(s, step)},${f3(step)})/0.07)':eval=frame`, `rgbashift=rh=-16:bh=16:gv=5:enable='lt(mod(t+${ph(s, step)},${f3(step)}),0.12)'`); }
  if (opts.strobe) parts.push(`eq=brightness='${opts.strobe}*exp(-mod(t+${ph(s, BEAT)},${f3(BEAT)})/0.05)':eval=frame`);
  if (opts.warm) parts.push("colorbalance=rs=0.04:gs=0.01:bs=-0.04:rm=0.03:bm=-0.03");
  if (opts.grain) parts.push(`noise=alls=${opts.grain}:allf=t`);
  if (opts.dip) parts.push(`fade=in:st=0:d=${opts.dip}:color=white`);
  let tail = parts.join(",");
  if (opts.glow) tail += `${tail ? "," : ""}format=gbrp,split[gA][gB];[gB]gblur=sigma=22[gC];[gA][gC]blend=all_mode=screen:all_opacity=${opts.glow},format=yuv420p`;
  b.g = b.g.replace(/\[v\]$/, `[fx0];[fx0]${tail || "null"}[v]`);
  return b;
};
// A wall of TVs, like the TV grid in the Oasis lyric video: the screens switch on one at a time.
// Tile: [source, start, look, lipSynced, mirrored]; lip-synced tiles follow the song like the lightning chorus.
const tv = (tiles, o = {}) => (d, s) => {
  const ins = ["-f", "lavfi", "-t", f3(d + 0.5), "-i", `color=c=0x0b1020:s=1920x1080:r=${FPS},vignette=angle=PI/3`], g = [];
  const W = 600, H = 338, gx = [30, 660, 1290], gy = [22, 371, 720];
  tiles.forEach(([src, at, look = "wide", sync, mirror], i) => {
    ins.push("-threads", "2", "-ss", f3(sync ? s + SYNC.bO : at), "-t", f3(d + 0.5), "-i", B);
    const on = f3(Math.min(d - 0.3, (o.stagger ?? BEAT) * i));
    g.push(`[${i + 1}:v]${LOOK[look]},${mirror ? "hflip," : ""}scale=${W}:${H},setsar=1,fps=${FPS},eq=saturation=1.25:contrast=1.08,format=rgba,pad=${W + 16}:${H + 16}:8:8:color=0x1c1f26,fade=in:st=${on}:d=0.06:alpha=1[t${i}]`);
  });
  let last = "[0:v]"; tiles.forEach((_, i) => { g.push(`${last}[t${i}]overlay=x=${gx[i % 3] - 8}:y=${gy[Math.floor(i / 3)] - 8}[w${i}]`); last = `[w${i}]`; });
  g.push(`${last}null[v]`);
  return { ins, g: g.join(";") };
};

// ---------- floating-screen sources ----------
const SCR = { light: ["B", 1641], mount: ["B", 470], sky2: ["B", 536, 3.5], bull: ["B", 1406], climb: ["B", 1782], laser: ["B", 2960], skyd: ["B", 288], joes: ["P", "0802a9", 9.8], cvs: ["P", "37bf42", 13], clock: ["P", "3385ce", 4.2, 2.2], tst: ["P", "cdd5e0", 0.5], tree: ["P", "dab941", 1], skip: ["P", "8fc1ef", 0.5], store: ["P", "9d1f4b", 0.2, 2.8], air: ["V", "d6cafc", 0], plane: ["V", "99e96d", 8], dance: ["V", "cb49b8", 3] };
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

// ---------- the edit: [song start, song end, builder] per block ----------
const PAGES = ["01_where-it-all-started", "03_silly-since-day-one", "04_looking-back", "05_the-early-years", "06_best-friends", "11_wheels-up", "08_lets-go-on-an-adventure", "09_our-harvard-stories"].map((p) => `${ALBUM}${p}.png`);
const o = (n) => dO(n), cvsDance = 26.30, feli = 28.21;
const XRAY = { at: 40.25, until: 42.75, box: [1552, 820, 1992, 1210] }; // the hands, palms up, on the x-rays line
const shots = [
  // 1 · She's Electric: intro and verse 1, Harvard Square
  [0, [[o(-46), o(-44), phone("9f0bf3", 0.2, { title: "gfx/title.png", fadeFromBlack: true })],
    [o(-44), o(-42), phoneSync("cvs", { flash: true })],
    [o(-42), o(-40), prog(2965, "wide")],
    [o(-40), cvsDance, phoneSync("cvs", { flash: true })],
    [cvsDance, feli, phoneSync("cvs")],
    [feli, o(-37), phone("721720", 17.0)],
    [o(-37), o(-35), phone("8fc1ef", 0.5)],
    [o(-35), o(-32), phoneSync("clock", { ramp: [36.95 - o(-35), 1.98] })],
    [o(-32), o(-31), phone("9d1f4b", 0.6)],
    [o(-31), o(-29), phone("dab941", 1)],
    [o(-29), o(-28), phone("db528d", 1.2)]]],
  // 2 · Live Like You Were Dying: verse 1 in the white room (x-ray hands), then the bucket list held for each line
  [1, [[dM(-2), dM(0), room("cM1", { screens: [{ src: "gfx2/freeze0.png", still: true, x: 150, y: 230, w: 840, rot: -3, dx: 3, dy: -1 }], dx: 330, scale: 0.92 })],
    [dM(0), dM(2), med("cM1")],
    [dM(2), dM(4), room("cM1", { screens: [L("kid_trumpet"), R("kid_spring", { at: 1.5 })] })],
    [dM(4), 39.5, med("cM1")],
    [39.5, 43.546, room("cM1", { med: true, xray: { at: XRAY.at - 39.5, until: XRAY.until - 39.5, box: XRAY.box } })],
    [43.546, dM(9), room("cM1", { screens: [R("kid_rink"), Lo("clock", { at: 1.2 })] })],
    [dM(9), dM(11), med("cM1")],
    [dM(11), dM(13), room("cM1", { screens: [L("kid_rocks"), R("tree", { at: 1.2 })] })],
    [dM(13), CH1.sky, med("cM1")],
    [CH1.sky, CH1.rocky, prog(282.5, "wide", { flash: true })],
    [CH1.rocky, CH1.bull, prog(429.5, "wide")],
    [CH1.bull, dM(18), prog(1404.0, "wide")]]],
  // 3 · She's Electric: pre-chorus and chorus 1, guitar on the laser stage, airport and takeoff, lip-sync takes, lightning on the hook
  [2, [[o(-28), o(-26), prog(2862, "wide")],
    [o(-26), PH.life[1], phone("e5bf4f", 0.4)],
    [PH.life[1], o(-20), phoneSync("life")],
    [o(-20), o(-18), tri([["d6cafc", 0.5], ["aacf16", 0.5], ["1af545", 0]])],
    [o(-18), o(-16), prog(2876, "wide")],
    [o(-16), o(-14), vert("cb49b8", 3)],
    [o(-14), o(-10), vert("99e96d", 8)],
    [o(-10), o(-9), prog(2995, "wide")],
    [o(-9), o(-5), phoneSync("tstation")],
    [o(-5), o(-3), progSync("wide", { shift: SHIFT_O, flash: true })],
    [o(-3), o(-1), progSync("med", { shift: SHIFT_O })],
    [o(-1), o(0), progSync("close", { shift: SHIFT_O })]]],
  // 4 · Live Like You Were Dying: chorus 1 continues, jump, chorus 2 ending (black dress)
  [3, [[dM(18), dM(20), room("cM1", { screens: [{ src: "gfx2/freeze2.png", still: true, x: 120, y: 200, w: 640, rot: -4, dx: 4, dy: -1 }, R("kid_swings", { at: 1.5 })] })],
    [dM(20), dM(22), med("cM1")],
    [dM(22) + 80.996, dM(22) + 86.996, room("cM2", { screens: [L("light"), R("kid_slide", { at: 1 })] })],
    [dM(22) + 86.996, dM(22) + 92.996, med("cM2")],
    [dM(22) + 92.996, 187.542, room("cM2", { screens: [R("climb"), Lo("kid_trumpet2", { at: 1.5 })] })]]],
  // 5 · She's Electric: verse 2 scrapbook, a TV wall of adventures, the fish, a strobing build, then chorus 2 as the climax
  [4, [[o(14), o(22), flip(PAGES, barO)],
    [o(22), o(26), fx(tv([["B", 288], ["B", 470], ["B", 1406], ["B", 1782], ["B", 1891, "cliff"], ["B", 2862], ["B", 304], ["B", 2995], ["B", 1641]]), { push: 0.05 })],
    [o(26), o(28), fx(fish(139.4, { flash: true }), { punch: 0.035 })],
    [o(28), o(30), fx(prog(1891, "cliff"), { punch: 0.035 })],
    [o(30), o(32), fx(prog(2970, "wide"), { punch: 0.05, strobe: 0.22 })],
    [o(32), o(34), fx(progSync("wide", { flash: true }), { punch: 0.03, hits: 1 })],
    [o(34), o(36), fx(progSync("med"), { punch: 0.03 })],
    [o(36), o(38), fx(progSync("close"), { punch: 0.03, hits: 2 })],
    [o(38), o(40), tv([["B",0,"wide",true,0],["B",0,"med",true,1],["B",0,"close",true,0],["B",0,"wide",true,1],["B",0,"med",true,0],["B",0,"close",true,1],["B",0,"wide",true,0],["B",0,"med",true,1],["B",0,"close",true,0]], { stagger: barO / 4 })],
    [o(40), o(42), fx(progSync("close"), { punch: 0.03 })],
    [o(42), o(44), fx(progSync("wide", { flash: true }), { punch: 0.04, hits: 1 })],
    [o(44), o(46), fx(progSync("med"), { punch: 0.04, hits: 1 })],
    [o(46), o(48), fx(tv([["B",0,"wide",true,0],["B",1406],["B",0,"close",true,1],["B",288],["B",0,"med",true,0],["B",2995],["B",0,"close",true,0],["B",470],["B",0,"wide",true,1]], { stagger: 0 }), { strobe: 0.18 })],
    [o(48), o(50), fx(progSync("close"), { punch: 0.04, hits: 1 })],
    [o(50), o(52), fx(progSync("wide"), { punch: 0.03 })]]],
  // 6 · Live Like You Were Dying: the finale in long, slow takes like the official video; colour comes back at the end
  [5, [[187.542, CH3.sky, fx(room("cM2", { screens: [{ src: "gfx2/freeze4.png", still: true, x: 120, y: 210, w: 640, rot: 3, dx: 3, dy: -1 }, R("kid_swings", { at: 2 })] }), { push: 0.06, glow: 0.25, grain: 6 })],
    [CH3.sky, CH3.rocky, fx(prog(305.0, "wide"), { dip: 0.35, glow: 0.2, warm: true })],
    [CH3.rocky, CH3.bull, fx(prog(470.0, "wide"), { glow: 0.2, warm: true })],
    [CH3.bull, 208.0, fx(prog(1410.5, "wide"), { glow: 0.2, warm: true })],
    [208.0, 220.542, fx(room("cM2", { screens: [L("kid_rink2", { at: 1 }), R("kid_slide2", { at: 4 }), Lo("kid_spring2", { at: 7 })] }), { push: 0.08, glow: 0.25, grain: 6, dip: 0.6 })],
    [220.542, 232.542, fx(med("cM2", true), { push: 0.07, glow: 0.25, grain: 6, dip: 0.5 })],
    [232.542, 247.5, fx(room("cM2", { screens: [
      L("kid_trumpet", { color: true, at: 0.6 }), R("kid_rocks", { color: true, at: 2.4 }), Lo("kid_swings2", { color: true, at: 4.2 }),
      UL("kid_rink", { color: true, at: 6.0 }), S("kid_spring", { color: true, x: 40, y: 30, w: 300, rot: -6, dx: 3, dy: 2, at: 7.8 }), S("kid_slide", { color: true, x: 1560, y: 430, w: 320, rot: 5, dx: -3, dy: -2, at: 9.6 })] }), { push: 0.1, glow: 0.3, grain: 5, dip: 0.5, warm: true })],
    [247.5, 257.5, null]]],
];
const segs = [];
for (const [bi, list] of shots) { const b = blocks[bi]; list.forEach(([s0, s1, make], k) => segs.push({ t0: b.out(s0), t1: b.out(s1), s0, make, block: bi, first: k === 0, last: k === list.length - 1 })); }
segs.at(-1).make = outro;
function outro(d) {
  const pages = readdirSync(ALBUM + "web/").filter((f) => /^\d\d_.*\.jpg$/.test(f)).slice(0, 11);
  const spots = [[120, 90, 520, -6], [1250, 70, 540, 5], [700, 40, 470, 2], [80, 600, 500, 4], [1300, 600, 520, -4], [690, 640, 480, -2], [420, 330, 430, 7], [1050, 340, 450, -7], [260, 70, 380, 3], [1500, 380, 380, -5], [930, 180, 400, 4]];
  const ins = [...VOID(d)], g = []; let last = "[0:v]";
  pages.forEach((f, i) => { ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", ALBUM + "web/" + f); const r = `${spots[i][3]}*PI/180`; g.push(`[${1 + i}:v]scale=${spots[i][2]}:-2,hue=s=0,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate=a=${r}:c=none:ow=rotw(${r}):oh=roth(${r}),fade=in:st=${f3(0.2 + i * 0.45)}:d=0.6:alpha=1[s${i}]`); g.push(`${last}[s${i}]overlay=x='${spots[i][0]}+${i % 2 ? -4 : 4}*t':y='${spots[i][1]}-2*t'[b${i}]`); last = `[b${i}]`; });
  const ti = 1 + pages.length; ins.push("-loop", "1", "-framerate", String(FPS), "-t", f3(d + 0.5), "-i", "gfx/title_dark.png");
  g.push(`color=c=0xF7F6F2:s=1920x1080:r=${FPS},format=rgba,geq=r=247:g=246:b=242:a='255*clip((T-5.6)/1.0,0,0.82)'[veil]`);
  g.push(`${last}[veil]overlay=shortest=1[bv];[${ti}:v]format=rgba,fade=in:st=6.0:d=1.0:alpha=1[t];[bv][t]overlay,fade=out:st=${f3(d - 1.5)}:d=1.4:color=white[v]`);
  return { ins, g: g.join(";") };
}

// ---------- render ----------
// The last shot of a block runs MIX seconds long and the first shot of the next starts MIX seconds early (in song time too),
// so both have real footage under the dissolve. The mix segment dissolves the two; the trimmed shots fill the rest.
const frameOf = (x) => Math.round(x * FPS);
const name = (i, tag = "") => `seg3/${String(i).padStart(3, "0")}${tag}.mp4`;
const run = (out, built, n) => new Promise((res, rej) => {
  const g = built.g.replace(/\[v\]$/, `,tpad=stop_mode=clone:stop_duration=10[v]`); // short phone clips: hold the last frame rather than run out
  execFile("ffmpeg", ["-loglevel", "error", "-y", ...built.ins, "-filter_complex", g, "-map", "[v]", "-frames:v", String(n), "-r", String(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", out], { maxBuffer: 1 << 26 }, (e, _o, err) => (e ? rej(new Error(`${out}: ${err || e.message}`)) : res(console.log(`${out} ok (${n})`))));
});
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);
async function pool(jobs, k = 3) { let i = 0; await Promise.all(Array.from({ length: k }, async () => { while (i < jobs.length) await jobs[i++](); })); }
process.on("unhandledRejection", (e) => { console.error(String(e?.stderr || "") || e?.message); process.exit(1); });
const span = (s) => { const pre = s.first && s.block > 0 ? MIX : 0, post = s.last && s.block < blocks.length - 1 ? MIX : 0; return { pre, post, n: frameOf(s.t1) - frameOf(s.t0) + Math.round(pre * FPS) + Math.round(post * FPS) }; };
function segJob(i) {
  const s = segs[i], { pre, n } = span(s);
  return () => run(name(i, "x"), s.make(n / FPS, s.s0 - pre), n);
}
function trimSeg(i) { // cut the mix lead-in / tail off a rendered shot
  const s = segs[i], { pre } = span(s), n = frameOf(s.t1) - frameOf(s.t0);
  ff(["-i", name(i, "x"), "-vf", `trim=start_frame=${Math.round(pre * FPS)}:end_frame=${Math.round(pre * FPS) + n},setpts=PTS-STARTPTS`, "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", name(i)]);
}
function mixSeg(bi) { // dissolve: tail of block bi's last shot with the head of block bi+1's first shot
  const a = segs.findLastIndex((s) => s.block === bi), b = segs.findIndex((s) => s.block === bi + 1), m = Math.round(MIX * FPS);
  const na = span(segs[a]).n;
  const A = bi === 4 ? `[0:v]trim=start_frame=${na - m - 90}:end_frame=${na - m},setpts=PTS-STARTPTS,reverse,setpts=PTS/1.25,fps=${FPS},noise=alls=28:allf=t,rgbashift=rh=-10:bh=10,eq=saturation=0.55:contrast=1.15,crop=1888:1062:'16+8*sin(n*1.7)':'9+6*sin(n*2.3)',scale=1920:1080,trim=end_frame=${m},setpts=PTS-STARTPTS,settb=1/${FPS}[a];` : `[0:v]trim=start_frame=${na - m},setpts=PTS-STARTPTS[a];`;
  const X = bi === 4 ? `xfade=transition=fade:duration=1.2:offset=${f3(MIX - 1.2)}` : `xfade=transition=fade:duration=${f3(MIX)}:offset=0`;
  ff(["-i", name(a, "x"), "-i", name(b, "x"), "-filter_complex", `${A}[1:v]trim=end_frame=${m},setpts=PTS-STARTPTS,settb=1/${FPS}[b];[a][b]${X},trim=end_frame=${m}[v]`, "-map", "[v]", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", `seg3/M${bi}.mp4`]);
  console.log(`mix ${bi}`);
}

// ---------- captions ----------
// lyrics.json: [{ "song": "O" | "M", "start": song seconds, "end": song seconds, "text": "…" }]. Empty lines are skipped.
const CAP_STYLE = {
  O: `font:900 64px/1 'Big Shoulders Display',Impact,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:#fff;text-shadow:0 0 10px #6cf,0 0 28px #1e5eff,0 0 60px #1e5eff,0 3px 0 #0b1020`,
  M: `font:italic 500 50px/1.15 'Playfair Display',Georgia,serif;color:#3b2b1f;text-shadow:0 0 14px rgba(255,250,240,.95),0 0 4px rgba(255,250,240,.95),0 0 28px rgba(255,250,240,.8)`,
};
function captionPng(i, line) {
  const html = path.resolve("cap", `c${i}.html`), png = path.resolve("cap", `c${i}.png`);
  const esc = line.text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>@import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&family=Playfair+Display:ital,wght@1,500&display=block');html,body{margin:0;width:1920px;height:1080px;background:transparent;overflow:hidden}div{position:absolute;left:120px;right:120px;bottom:${line.song === "O" ? 70 : 84}px;text-align:center;${CAP_STYLE[line.song]}}</style></head><body><div>${esc}</div></body></html>`);
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  execFileSync(edge, [`--user-data-dir=${path.resolve("cap", "prof")}`, "--no-first-run", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", "--window-size=1920,1080", "--virtual-time-budget=6000", `--screenshot=${png}`, pathToFileURL(html).href], { stdio: "ignore" });
  const until = Date.now() + 30000; while (!existsSync(png) && Date.now() < until) execFileSync("node", ["-e", "setTimeout(()=>{},300)"]);
  return png;
}
function outTime(song, s) { // song time → output time, if that moment of the song is in the cut
  for (const b of blocks) { if (b.song !== song) continue; if ((s >= b.from && s < b.to) || (b.jumpTo && s >= b.jumpTo && s < b.jumpEnd)) return b.out(s); }
  return null;
}
function captions(input, output) {
  const lines = existsSync("lyrics.json") ? JSON.parse(readFileSync("lyrics.json", "utf8")).filter((l) => l.text && l.text.trim()) : [];
  const placed = lines.map((l, i) => ({ ...l, i, a: outTime(l.song, l.start), b: outTime(l.song, l.end - 0.01) })).filter((l) => l.a !== null && l.b !== null);
  if (!placed.length) { console.log("no caption lines filled in yet; video left without captions"); return false; }
  const ins = ["-i", input], g = []; let last = "[0:v]";
  placed.forEach((l, k) => {
    ins.push("-loop", "1", "-framerate", String(FPS), "-i", captionPng(l.i, l));
    const d = l.b - l.a;
    // Oasis: snaps in with a quick scale pop and a flicker. McGraw: drifts up and fades in slowly.
    const anim = l.song === "O"
      ? `scale=w='1920*(1+0.12*max(0,1-(t-${f3(l.a)})/0.18))':h=-1:eval=frame,crop=1920:1080,fade=in:st=${f3(l.a)}:d=0.08:alpha=1,fade=out:st=${f3(l.b - 0.12)}:d=0.12:alpha=1`
      : `fade=in:st=${f3(l.a)}:d=0.6:alpha=1,fade=out:st=${f3(l.b - 0.5)}:d=0.5:alpha=1`;
    const y = l.song === "O" ? `'(random(1)-0.5)*4*lt(t-${f3(l.a)},0.3)'` : `'14*max(0,1-(t-${f3(l.a)})/1.2)'`;
    g.push(`[${k + 1}:v]format=rgba,setpts=PTS-STARTPTS+${f3(l.a)}/TB,${anim}[c${k}]`);
    g.push(`${last}[c${k}]overlay=x=0:y=${y}:enable='between(t,${f3(l.a)},${f3(l.b)})':eof_action=pass[o${k}]`); last = `[o${k}]`;
  });
  ff([...ins, "-filter_complex", g.join(";"), "-map", last, "-map", "0:a", "-t", f3(TOTAL), "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", output]);
  console.log(`captions: ${placed.length} lines`);
  return true;
}

writeFileSync("segs5.json", JSON.stringify({ total: TOTAL, blocks: blocks.map((b) => ({ song: b.song, from: b.from, to: b.to, t0: +b.t0.toFixed(3), len: +b.len.toFixed(3), mixT: b.mixT })), segs: segs.map((s, i) => ({ i, block: s.block, s0: +s.s0.toFixed(3), t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3) })) }, null, 1));
const [mode = "all", ...nums] = process.argv.slice(2);
if (mode === "audio" || mode === "all") buildAudio();
if (mode === "segs" || mode === "all") {
  makeScreens();
  const want = nums.length ? nums.map(Number) : segs.map((_, i) => i);
  await pool(want.filter((i) => blocks[segs[i].block].song === "O").map(segJob));
  // McGraw blocks open with the last Oasis frame on a floating screen.
  blocks.forEach((b, bi) => { const a = segs.findLastIndex((s) => s.block === bi); if (b.song === "O" && bi < blocks.length - 1 && existsSync(name(a, "x"))) ff(["-sseof", `-${f3(MIX + 0.05)}`, "-i", name(a, "x"), "-frames:v", "1", "-update", "1", `gfx2/freeze${bi}.png`]); });
  await pool(want.filter((i) => blocks[segs[i].block].song === "M").map(segJob));
  for (const i of want) trimSeg(i);
}
if (mode === "mix" || mode === "all") for (const bi of (mode === "mix" && nums.length ? nums.map(Number) : blocks.slice(0, -1).map((_, i) => i))) mixSeg(bi);
if (mode === "join" || mode === "all") {
  const order = []; segs.forEach((s, i) => { order.push(`${String(i).padStart(3, "0")}.mp4`); if (s.last && s.block < blocks.length - 1) order.push(`M${s.block}.mp4`); });
  writeFileSync("seg3/list.txt", order.map((f) => `file '${f}'`).join("\n"));
  ff(["-f", "concat", "-safe", "0", "-i", "seg3/list.txt", "-i", "master5.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", "live_like_you_were_electric_v5_nocaps.mp4"]);
  console.log("joined", f3(TOTAL));
}
if (mode === "captions" || mode === "all") {
  if (!captions("live_like_you_were_electric_v5_nocaps.mp4", "live_like_you_were_electric_v5.mp4")) ff(["-i", "live_like_you_were_electric_v5_nocaps.mp4", "-c", "copy", "live_like_you_were_electric_v5.mp4"]);
}
if (mode === "trim") for (const i of nums.map(Number)) trimSeg(i);
