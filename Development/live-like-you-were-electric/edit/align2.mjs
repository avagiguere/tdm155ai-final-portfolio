import { execFileSync } from "node:child_process";
const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const mod = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features, pcm };").toString("base64"));
const { features, pcm } = mod;
const D = 4, B = 24, FPS = 62.5 / D;
const prep = (f) => { const n = Math.floor(f.nf / D), out = new Float32Array(n * B); for (let i = 0; i < n; i++) for (let b = 0; b < B; b++) { let s = 0; for (let k = 0; k < D; k++) s += f.bands[(i * D + k) * B + b]; out[i * B + b] = s / D; }
  // per-frame: subtract frame mean (spectral shape), then per-band temporal derivative-ish normalize
  for (let i = 0; i < n; i++) { let m = 0; for (let b = 0; b < B; b++) m += out[i * B + b]; m /= B; let v = 0; for (let b = 0; b < B; b++) { out[i * B + b] -= m; v += out[i * B + b] ** 2; } v = Math.sqrt(v) || 1; for (let b = 0; b < B; b++) out[i * B + b] /= v; }
  return { x: out, n }; };
const songs = { O: prep(features(pcm("song_O.wav"))), M: prep(features(pcm("song_M.wav"))) };
const cam = prep(features(pcm(process.argv[2])));
const WL = Math.round(30 * FPS), ST = Math.round(10 * FPS);
for (let w = 0; w + WL < cam.n; w += ST) {
  const res = [];
  for (const [k, sg] of Object.entries(songs)) for (let l = 0; l + WL < sg.n; l++) { let s = 0; for (let i = 0; i < WL; i++) { const a = (w + i) * B, c = (l + i) * B; for (let b = 0; b < B; b++) s += cam.x[a + b] * sg.x[c + b]; } res.push([s / WL, k, l]); }
  res.sort((a, b) => b[0] - a[0]);
  const mean = res.reduce((a, r) => a + r[0], 0) / res.length, sd = Math.sqrt(res.reduce((a, r) => a + (r[0] - mean) ** 2, 0) / res.length);
  const [s, k, l] = res[0];
  console.log(`${(w / FPS).toFixed(0).padStart(5)} ${k} z=${((s - mean) / sd).toFixed(1)} songT=${(l / FPS).toFixed(1)} off=${((l - w) / FPS).toFixed(2)}`);
}
