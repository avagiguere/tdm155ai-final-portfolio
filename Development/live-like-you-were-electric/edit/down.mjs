const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features, pcm } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features, pcm };").toString("base64"));
const FPS = 62.5;
for (const [song, beat0, per, t0, t1] of [["O", 100.412, 60 / 125.5, 60, 205], ["M", 20.296, 0.75, 20, 240]]) {
  const f = features(pcm(`song_${song}.wav`)), lo = new Float32Array(f.nf);
  for (let i = 0; i < f.nf; i++) { let s = 0; for (let b = 0; b < 6; b++) s += f.bands[i * 24 + b]; lo[i] = s; } // low bands: kick/bass
  const acc = [0, 0, 0, 0];
  for (let k = Math.ceil((t0 - beat0) / per); beat0 + k * per < t1; k++) { const i = Math.round((beat0 + k * per) * FPS); const d = lo[i + 2] - lo[i - 3]; acc[((k % 4) + 4) % 4] += d; }
  console.log(song, acc.map((x) => x.toFixed(0)).join(" "));
}
