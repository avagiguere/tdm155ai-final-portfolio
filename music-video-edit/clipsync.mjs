// For each short clip: does its audio contain one of the songs, and where?
const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features, pcm } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features, pcm };").toString("base64"));
const FPS = 62.5, S = { O: features(pcm("song_O.wav")).flux, M: features(pcm("song_M.wav")).flux };
const ncc = (a, a0, b, b0, len) => { let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0; for (let i = 0; i < len; i++) { const x = a[a0 + i], y = b[b0 + i]; sa += x; sb += y; sab += x * y; saa += x * x; sbb += y * y; } const c = sab - sa * sb / len, va = saa - sa * sa / len, vb = sbb - sb * sb / len; return va > 0 && vb > 0 ? c / Math.sqrt(va * vb) : 0; };
for (const f of process.argv.slice(2)) {
  const c = features(pcm(f)).flux, len = Math.min(c.length - 5, Math.round(12 * FPS));
  if (len < 2 * FPS) { console.log(f.slice(6, 12), "too short"); continue; }
  const all = [];
  for (const [k, s] of Object.entries(S)) for (let l = 0; l + len < s.length; l++) all.push([ncc(c, 2, s, l, len), k, l]);
  all.sort((a, b) => b[0] - a[0]);
  const m = all.reduce((a, r) => a + r[0], 0) / all.length, sd = Math.sqrt(all.reduce((a, r) => a + (r[0] - m) ** 2, 0) / all.length);
  const [s, k, l] = all[0];
  console.log(f.slice(6, 12), k, `z=${((s - m) / sd).toFixed(1)}`, `r=${s.toFixed(2)}`, `songT@clip0=${((l - 2) / FPS).toFixed(2)}`);
}
