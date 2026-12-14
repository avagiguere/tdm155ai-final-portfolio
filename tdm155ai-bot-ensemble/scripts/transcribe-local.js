// Run the transcriber pipeline on a local audio/video file, no Slack needed.
//   node scripts/transcribe-local.js path/to/file.mp4
// Output lands in $AUDIO_TRANSCRIPTION_DIR/local-<name>/ (default _temp/transcriptions).
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { config } from "../src/lib/config.js";
import { transcribeFile } from "../src/bots/transcriber/index.js";

const inputPath = path.resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("usage: node scripts/transcribe-local.js <media file>");
  process.exit(1);
}
const { size, birthtimeMs } = await stat(inputPath);
const name = path.basename(inputPath);
const jobDir = path.join(config.transcriber.outputDir, `local-${path.parse(name).name}`);
await mkdir(jobDir, { recursive: true });

const result = await transcribeFile({
  inputPath,
  jobDir,
  metadata: { id: path.parse(name).name, name, size, created: Math.floor(birthtimeMs / 1000), mimetype: undefined },
  context: { fileId: name, channelId: "local", messageTs: "local", threadTs: "local" },
});
console.log(JSON.stringify({
  provider: config.transcriber.provider,
  title: result.title,
  stem: result.stem,
  speakers: result.raw.speakers,
  duration_seconds: result.raw.duration_seconds,
  segments: result.raw.segments?.length,
  json: result.rawJsonPath,
  markdown: result.markdownPath,
}, null, 2));
