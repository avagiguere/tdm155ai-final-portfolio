// Puts the rendered spreads in story order (final/NN_name.png) and makes the flip sequence (final/scrapbook_flip.mp4):
// 1920×1080, 30 fps, each spread held ~2 bars of Oasis with a slow push-in, then the next page covers it.
// Run: node make-video.mjs [bpm]   (default 123; two bars = 8 beats)
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { album } from "./build-album.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const final = path.join(here, "final");
mkdirSync(final, { recursive: true });
for (const f of readdirSync(final)) if (f.endsWith(".png")) rmSync(path.join(final, f)); // drop the previous run's pages

// Story order: the mixed spreads from build-album.mjs, as [page id, file name].
const order = Object.entries(album).map(([id, { name }]) => [id, name]);
const bpm = Number(process.argv[2]) || 123;
const hold = (8 * 60) / bpm;      // two bars of 4 beats
const fade = 0.6;                  // page transition
const fps = 30;

const segs = [];
order.forEach(([n, name], i) => {
  const src = path.join(here, "pages", `${n}.png`);
  const png = path.join(final, `${String(i + 1).padStart(2, "0")}_${name}.png`);
  copyFileSync(src, png);
  const seg = path.join(final, `.seg${i}.mp4`);
  const dur = hold + fade;
  const frames = Math.round(dur * fps);
  // Blurred copy fills 16:9; the page sits on top, slowly pushing in 4%.
  const filter = [
    `[0]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=30:2,eq=brightness=-0.08[bg]`,
    `[0]scale=1300:1040,zoompan=z='1+0.04*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1300x1040:fps=${fps}[fg]`,
    `[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p[v]`,
  ].join(";");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-loop", "1", "-framerate", String(fps), "-t", dur.toFixed(3), "-i", png, "-filter_complex", filter, "-map", "[v]", "-t", dur.toFixed(3), "-r", String(fps), "-c:v", "libx264", "-crf", "18", "-preset", "medium", seg]);
  segs.push(seg);
});

// Chain the segments with a "cover" transition (the next page slides over, like turning a page).
const inputs = segs.flatMap((s) => ["-i", s]);
let chain = "", last = "[0]", t = hold;
for (let i = 1; i < segs.length; i++) {
  const outLabel = i === segs.length - 1 ? "[v]" : `[x${i}]`;
  chain += `${last}[${i}]xfade=transition=coverleft:duration=${fade}:offset=${t.toFixed(3)}${outLabel};`;
  last = outLabel;
  t += hold;
}
const outFile = path.join(final, "scrapbook_flip.mp4");
execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...inputs, "-filter_complex", chain.replace(/;$/, ""), "-map", "[v]", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outFile]);
console.log(`wrote ${outFile}: ${order.length} spreads, ${hold.toFixed(2)} s each at ${bpm} BPM`);
