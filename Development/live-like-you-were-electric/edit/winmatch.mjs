// Match a window [a,b] of a clip against Oasis with chroma and with onset flux; print the top lags for each.
import { execFileSync } from "node:child_process";
import { chroma } from "./chroma.mjs";
const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features };").toString("base64"));
const pcm = (f, a, b, hp) => { const args = ["-loglevel", "error", "-ss", String(a), "-t", String(b - a), "-i", f]; if (hp) args.push("-af", hp); const buf = execFileSync("ffmpeg", [...args, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], { maxBuffer: 1 << 30 }); return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4); };
const songC = chroma(pcm("song_O.wav", 0, 999)), songF = features(pcm("song_O.wav", 0, 999)).flux;
const top = (res, fps, k = 4) => { const s = res.slice().sort((x, y) => y[0] - x[0]); const vals = res.map((r) => r[0]); const m = vals.reduce((a, b) => a + b) / vals.length, sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length); const out = []; for (const r of s) { if (out.every((o) => Math.abs(o[1] - r[1]) > fps)) out.push(r); if (out.length === k) break; } return out.map(([v, l]) => `${(l / fps).toFixed(2)}(z${((v - m) / sd).toFixed(1)})`).join(" "); };
for (const spec of process.argv.slice(2)) {
  const [f, a, b] = spec.split(":"); const file = `board/${f}`;
  const c = chroma(pcm(file, +a, +b, "highpass=f=300")), rc = [];
  for (let l = 0; l + c.n < songC.n; l++) { let s = 0; for (let i = 0; i < c.n; i++) for (let p = 0; p < 12; p++) s += c.x[i * 12 + p] * songC.x[(l + i) * 12 + p]; rc.push([s / c.n, l]); }
  const fl = features(pcm(file, +a, +b)).flux, rf = [], L = fl.length - 4;
  for (let l = 0; l + L < songF.length; l++) { let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0; for (let i = 0; i < L; i++) { const x = fl[2 + i], y = songF[l + i]; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; } const cv = sab - sa * sb / L, va = saa - sa * sa / L, vb = sbb - sb * sb / L; rf.push([va > 0 && vb > 0 ? cv / Math.sqrt(va * vb) : 0, l]); }
  console.log(`${f.slice(0, 6)} [${a}-${b}]  chroma songT@winStart: ${top(rc, 40)}   flux: ${top(rf, 62.5)}`);
}
