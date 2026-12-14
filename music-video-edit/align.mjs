// Finds where each song was playing in each camera file by matching onset envelopes.
// Usage: node align.mjs aud_c.wav [aud_d.wav ...]  → prints takes: camera start/end, song, song offset
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const SR = 16000, N = 1024, HOP = 256, FPS = SR / HOP; // 62.5 frames/s
function pcm(file) {
  const buf = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, xi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + len / 2] = ur - xr; im[i + k + len / 2] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
// 24 log-spaced bands from 100 Hz to 6 kHz.
const B = 24, edges = Array.from({ length: B + 1 }, (_, i) => Math.round((100 * Math.pow(60, i / B)) / (SR / N)));
const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
export function features(x) {
  const nf = Math.floor((x.length - N) / HOP), bands = new Float32Array(nf * B), flux = new Float32Array(nf);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let f = 0; f < nf; f++) {
    for (let i = 0; i < N; i++) { re[i] = x[f * HOP + i] * win[i]; im[i] = 0; }
    fft(re, im);
    for (let b = 0; b < B; b++) { let s = 0; for (let k = edges[b]; k < Math.max(edges[b + 1], edges[b] + 1); k++) s += re[k] * re[k] + im[k] * im[k]; bands[f * B + b] = Math.log(1e-6 + s); }
    if (f) { let s = 0; for (let b = 0; b < B; b++) { const d = bands[f * B + b] - bands[(f - 1) * B + b]; if (d > 0) s += d; } flux[f] = s; }
  }
  // Remove the slow trend so loudness differences don't matter.
  const out = new Float32Array(nf), W = 31; let acc = 0;
  for (let f = 0; f < nf; f++) { acc += flux[f]; if (f >= W) acc -= flux[f - W]; out[f] = flux[f] - acc / Math.min(f + 1, W); }
  return { flux: out, bands, nf };
}
function ncc(a, a0, len, b, b0) {
  let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < len; i++) { const x = a[a0 + i], y = b[b0 + i]; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; }
  const cov = sab - (sa * sb) / len, va = saa - (sa * sa) / len, vb = sbb - (sb * sb) / len;
  return va > 0 && vb > 0 ? cov / Math.sqrt(va * vb) : 0;
}
const songs = { O: features(pcm("song_O.wav")), M: features(pcm("song_M.wav")) };
const result = {};
for (const file of process.argv.slice(2)) {
  const cam = features(pcm(file));
  const WL = Math.round(10 * FPS), ST = Math.round(5 * FPS), rows = [];
  for (let w = 0; w + WL < cam.nf; w += ST) {
    let best = { s: 0 };
    for (const [k, sg] of Object.entries(songs)) for (let l = 0; l + WL < sg.nf; l++) { const s = ncc(cam.flux, w, WL, sg.flux, l); if (s > best.s) best = { s, song: k, lag: l }; }
    rows.push({ t: w / FPS, ...best, off: best.song ? (best.lag - w) / FPS : null });
  }
  // Group windows that agree on song and offset (within 0.15 s) into takes.
  const takes = [];
  for (const r of rows) {
    if (r.s < 0.35) continue;
    const last = takes[takes.length - 1];
    if (last && last.song === r.song && Math.abs(last.off - r.off) < 0.15 && r.t - last.end <= 10) { last.end = r.t + 10; last.n++; last.score += r.s; }
    else takes.push({ song: r.song, off: r.off, start: r.t, end: r.t + 10, n: 1, score: r.s });
  }
  result[file] = { takes: takes.filter((t) => t.n >= 2).map((t) => ({ ...t, score: +(t.score / t.n).toFixed(2), songFrom: +(t.start + t.off).toFixed(1), songTo: +(t.end + t.off).toFixed(1) })), rows };
  console.log(`\n== ${file}`);
  for (const t of result[file].takes) console.log(`${t.song}  cam ${t.start.toFixed(0).padStart(5)}–${t.end.toFixed(0).padEnd(5)} song ${t.songFrom}–${t.songTo}  off ${t.off.toFixed(3)}  n=${t.n} score=${t.score}`);
}
writeFileSync("align.json", JSON.stringify(result));
