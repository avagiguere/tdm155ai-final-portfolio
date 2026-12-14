const src = (await import("node:fs")).readFileSync("align.mjs", "utf8").split("const songs =")[0].replace("export function", "function");
const { features, pcm } = await import("data:text/javascript;base64," + Buffer.from(src + "\nexport { features, pcm };").toString("base64"));
const song = process.argv[2], f = features(pcm(`song_${song}.wav`)), B = 24, R = 10; // 10 feature rows/s
const n = Math.floor(f.nf / 6.25), x = new Float32Array(n * B);
for (let i = 0; i < n; i++) { for (let b = 0; b < B; b++) { let s = 0; for (let k = 0; k < 6; k++) s += f.bands[(Math.floor(i * 6.25) + k) * B + b]; x[i * B + b] = s / 6; } let m = 0; for (let b = 0; b < B; b++) m += x[i * B + b]; m /= B; let v = 0; for (let b = 0; b < B; b++) { x[i * B + b] -= m; v += x[i * B + b] ** 2; } v = Math.sqrt(v) || 1; for (let b = 0; b < B; b++) x[i * B + b] /= v; }
const sim = (a, c, L) => { let s = 0; for (let i = 0; i < L; i++) for (let b = 0; b < B; b++) s += x[(a + i) * B + b] * x[(c + i) * B + b]; return s / L; };
const [a0, a1, b0, b1, L] = process.argv.slice(3).map(Number);
const res = [];
for (let a = a0 * R; a <= a1 * R; a++) for (let c = b0 * R; c <= b1 * R && c + L * R < n; c++) res.push([sim(a, c, L * R), a / R, c / R]);
res.sort((p, q) => q[0] - p[0]);
const seen = [];
for (const r of res) { if (seen.some((s) => Math.abs(s[1] - r[1]) < 3 && Math.abs(s[2] - r[2]) < 3)) continue; seen.push(r); if (seen.length >= 12) break; }
for (const r of seen) console.log(r[0].toFixed(3), "a", r[1].toFixed(1), "b", r[2].toFixed(1));
