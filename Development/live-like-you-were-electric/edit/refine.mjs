// Fine sync for phone takes: around a candidate song time for clip t=0, score chroma + flux over the clip's quiet window.
import { execFileSync } from "node:child_process";
import { chroma } from "./chroma.mjs";
const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features };").toString("base64"));
const pcm = (f, a, b, hp) => { const args = ["-loglevel", "error", "-ss", String(a), "-t", String(b - a), "-i", f]; if (hp) args.push("-af", hp); const buf = execFileSync("ffmpeg", [...args, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], { maxBuffer: 1 << 30 }); return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4); };
const SC = chroma(pcm("song_O.wav", 0, 999)), SF = features(pcm("song_O.wav", 0, 999)).flux;
const z = (arr) => { const m = arr.reduce((a, b) => a + b) / arr.length, sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length) || 1; return arr.map((v) => (v - m) / sd); };
for (const spec of process.argv.slice(2)) {
  const [id, a, b, ...cands] = spec.split(":"); const file = `board/${id}.mp4`;
  const C = chroma(pcm(file, +a, +b, "highpass=f=300")), F = features(pcm(file, +a, +b)).flux;
  for (const cand of cands.map(Number)) {
    const offs = [], cs = [], fs = [];
    for (let d = -1.5; d <= 1.5001; d += 0.016) {
      const t0 = cand + +a + d; // song time at window start
      const lc = Math.round(t0 * 40); let s = 0; for (let i = 0; i < C.n; i++) for (let p = 0; p < 12; p++) s += C.x[i * 12 + p] * SC.x[(lc + i) * 12 + p]; cs.push(s / C.n);
      const lf = Math.round(t0 * 62.5), L = F.length - 4; let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0; for (let i = 0; i < L; i++) { const x = F[2 + i], y = SF[lf + i]; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; } fs.push((sab - sa * sb / L) / Math.sqrt((saa - sa * sa / L) * (sbb - sb * sb / L)));
      offs.push(cand + d);
    }
    const zc = z(cs), zf = z(fs), comb = zc.map((v, i) => v + zf[i]);
    let bi = 0; comb.forEach((v, i) => { if (v > comb[bi]) bi = i; });
    console.log(`${id.slice(0, 6)} cand ${cand}: best clip0→song ${offs[bi].toFixed(3)}  zChroma ${zc[bi].toFixed(1)} zFlux ${zf[bi].toFixed(1)}  rawFlux ${fs[bi].toFixed(2)}`);
  }
}
