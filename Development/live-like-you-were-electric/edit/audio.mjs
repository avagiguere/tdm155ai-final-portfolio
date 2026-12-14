import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import * as tl from "./timeline.mjs";
const SR = 48000;
const read = (f, gainDb) => { const b = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-af", `volume=${gainDb}dB`, "-f", "f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
// Level both songs to about -14 LUFS (measured: Oasis -5.4, McGraw -18.7).
const o = read("song_O_48k.wav", -8.6), m = read("song_M_48k.wav", 4.7);
const out = new Float32Array(Math.ceil(tl.T.end * SR + SR) * 2);
let w = 0;
const put = (src, from, to, fadeIn = 0.02, fadeOut = 0.02) => { const a = Math.round(from * SR), n = Math.round((to - from) * SR); for (let i = 0; i < n; i++) { let g = 1; if (i < fadeIn * SR) g = i / (fadeIn * SR); if (n - i < fadeOut * SR) g = Math.min(g, (n - i) / (fadeOut * SR)); out[(w + i) * 2] += src[(a + i) * 2] * g; out[(w + i) * 2 + 1] += src[(a + i) * 2 + 1] * g; } w += n; };
put(o, tl.oIn, tl.oFreeze, 0.03, 0);
// Tape stop: playback rate falls from 1 to 0 over `tape` seconds; read position is its integral.
{ const n = Math.round(tl.tape * SR); let pos = tl.oFreeze * SR; for (let i = 0; i < n; i++) { const p = i / n, rate = Math.pow(1 - p, 1.6); pos += rate; const j = Math.floor(pos), f = pos - j, g = p > 0.75 ? (1 - p) / 0.25 : 1; for (let c = 0; c < 2; c++) out[(w + i) * 2 + c] = (o[j * 2 + c] * (1 - f) + o[(j + 1) * 2 + c] * f) * g; } w += n; }
w += Math.round(tl.hush * SR);
put(m, 0, tl.mJumpFrom, 0.01, 0.04);
w -= Math.round(tl.XF * SR); // crossfade across the jump
put(m, tl.mJumpTo, tl.mEnd, 0.04, 2.5);
// Soft limiter so the McGraw boost never clips.
for (let i = 0; i < w * 2; i++) { const x = out[i]; out[i] = Math.abs(x) < 0.85 ? x : Math.sign(x) * (0.85 + 0.15 * Math.tanh((Math.abs(x) - 0.85) / 0.15)); }
writeFileSync("master.f32", Buffer.from(out.buffer, 0, w * 8));
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "master.f32", "-c:a", "pcm_s24le", "master.wav"]);
console.log("master", (w / SR).toFixed(3), "s; timeline", JSON.stringify(tl.T));
