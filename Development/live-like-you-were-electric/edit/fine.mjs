// Beat grids for both songs, precise sync offsets for each take, and the McGraw jump.
const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features, pcm } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features, pcm };").toString("base64"));
const FPS = 62.5;
const ncc = (a, a0, b, b0, len) => { let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0; for (let i = 0; i < len; i++) { const x = a[a0 + i], y = b[b0 + i]; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; } const c = sab - sa * sb / len, va = saa - sa * sa / len, vb = sbb - sb * sb / len; return va > 0 && vb > 0 ? c / Math.sqrt(va * vb) : 0; };
const S = { O: features(pcm("song_O.wav")).flux, M: features(pcm("song_M.wav")).flux };
// Beat grid: tempo by autocorrelation, then phase by comb sum over [t0,t1].
function grid(f, t0, t1, lo, hi) {
  const a = Math.round(t0 * FPS), b = Math.round(t1 * FPS); let best = [0, 0];
  for (let bpm = lo; bpm <= hi; bpm += 0.05) { const p = (60 / bpm) * FPS; let s = 0, n = 0; for (let k = 1; k <= 8; k++) for (let i = a; i + k * p < b; i++) { const j = i + k * p, j0 = Math.floor(j), fr = j - j0; s += f[i] * (f[j0] * (1 - fr) + f[j0 + 1] * fr); n++; } if (s / n > best[0]) best = [s / n, bpm]; }
  const bpm = best[1], p = (60 / bpm) * FPS; let bp = [-1e9, 0];
  for (let ph = 0; ph < p; ph += 0.25) { let s = 0; for (let x = a + ph; x < b; x += p) s += f[Math.round(x)] + 0.5 * (f[Math.round(x) - 1] + f[Math.round(x) + 1]); if (s > bp[0]) bp = [s, ph]; }
  return { bpm: +bpm.toFixed(2), beat0: +((a + bp[1]) / FPS).toFixed(3), period: 60 / bpm };
}
console.log("O grid", JSON.stringify(grid(S.O, 100, 205, 110, 135)));
console.log("M grid", JSON.stringify(grid(S.M, 20, 240, 70, 90)));
// Precise offsets: best lag around the coarse one, per 10 s window, so drift would show.
const cams = { c: features(pcm("aud_c.wav")).flux, b: features(pcm("aud_b.wav")).flux };
for (const [cam, song, off, t0, t1] of [["c", "M", -963.28, 970, 1050], ["c", "M", -1009.41, 1115, 1250], ["c", "O", -1510.02, 1673, 1710], ["b", "O", -1510.14, 1673, 1710]]) {
  const out = [];
  for (let t = t0; t + 10 <= t1; t += 10) { let best = [-1, 0]; for (let d = -20; d <= 20; d++) { const lag = Math.round((t + off) * FPS) + d; const s = ncc(cams[cam], Math.round(t * FPS), S[song], lag, Math.round(10 * FPS)); if (s > best[0]) best = [s, d]; } out.push(`${t}:${(off + best[1] / FPS).toFixed(3)}(${best[0].toFixed(2)})`); }
  console.log(cam, song, out.join(" "));
}
// McGraw jump: refine the 81 s shift around song 85–90.
let bj = [-1, 0];
for (let d = 80.5 * FPS; d <= 81.5 * FPS; d++) { const s = ncc(S.M, Math.round(80 * FPS), S.M, Math.round(80 * FPS + d), Math.round(10 * FPS)); if (s > bj[0]) bj = [s, d / FPS]; }
console.log("M shift", bj[1].toFixed(3), bj[0].toFixed(3));
