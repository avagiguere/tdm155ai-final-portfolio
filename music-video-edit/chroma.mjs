// Melody/harmony matching: 12-bin chroma per frame, cosine similarity along each lag.
import { execFileSync } from "node:child_process";
const SR = 16000, N = 4096, HOP = 400, FPS = SR / HOP; // 40 frames/s
const pcm = (f) => { const b = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
const pcOf = new Int8Array(N / 2).fill(-1);
for (let k = 1; k < N / 2; k++) { const f = k * SR / N; if (f >= 180 && f <= 1800) pcOf[k] = ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12; }
export function chroma(x) {
  const nf = Math.floor((x.length - N) / HOP), out = new Float32Array(nf * 12), re = new Float64Array(N), im = new Float64Array(N);
  for (let f = 0; f < nf; f++) { for (let i = 0; i < N; i++) { re[i] = x[f * HOP + i] * win[i]; im[i] = 0; } fft(re, im); const c = new Float64Array(12); for (let k = 1; k < N / 2; k++) if (pcOf[k] >= 0) c[pcOf[k]] += Math.sqrt(re[k] * re[k] + im[k] * im[k]); let m = 0; for (let p = 0; p < 12; p++) { c[p] = Math.log(1 + 50 * c[p]); m += c[p]; } m /= 12; let v = 0; for (let p = 0; p < 12; p++) { c[p] -= m; v += c[p] * c[p]; } v = Math.sqrt(v) || 1; for (let p = 0; p < 12; p++) out[f * 12 + p] = c[p] / v; }
  return { x: out, n: nf };
}
if (process.argv[1].endsWith("chroma.mjs")) {
  const song = chroma(pcm("song_O.wav"));
  for (const f of process.argv.slice(2)) {
    const c = chroma(pcm(f)), len = c.n - 2, res = [];
    for (let l = 0; l + len < song.n; l++) { let s = 0; for (let i = 0; i < len; i++) for (let p = 0; p < 12; p++) s += c.x[i * 12 + p] * song.x[(l + i) * 12 + p]; res.push([s / len, l]); }
    const sorted = res.map((r) => r[0]).sort((a, b) => b - a), m = sorted.reduce((a, b) => a + b, 0) / sorted.length, sd = Math.sqrt(sorted.reduce((a, b) => a + (b - m) ** 2, 0) / sorted.length);
    const top = res.slice().sort((a, b) => b[0] - a[0]); const picks = []; for (const r of top) { if (picks.every((p) => Math.abs(p[1] - r[1]) > 2 * FPS)) picks.push(r); if (picks.length === 3) break; }
    console.log(f.slice(6, 12), `dur=${(c.n / FPS).toFixed(1)}`, picks.map(([s, l]) => `songT=${(l / FPS).toFixed(2)} z=${((s - m) / sd).toFixed(1)}`).join(" | "));
  }
}
