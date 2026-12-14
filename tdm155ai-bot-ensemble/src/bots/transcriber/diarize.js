import { readFile } from "node:fs/promises";
import path from "node:path";
import { runCommand, probeDurationMs } from "../../lib/media/ffmpeg.js";
import { logger } from "../../lib/logger.js";

// Speaker diarization via OpenAI's gpt-4o-transcribe-diarize. The model
// labels speakers per request, so a long recording split into chunks would
// come back with unrelated "A"/"B" labels in every chunk. To keep labels
// stable we transcribe the first chunk alone, cut a short reference clip for
// each speaker it found, and pass those clips as known_speaker_references to
// every later chunk. Segment times are re-based onto the whole recording
// using each chunk's probed duration.

const KNOWN_SPEAKER_LIMIT = 4;
const REF_MIN_SECONDS = 2;
const REF_MAX_SECONDS = 10;

export async function diarizeChunks({ chunkPaths, jobDir, transcribeChunk, concurrency, useReferences, fileId }) {
  const durations = await Promise.all(chunkPaths.map((p) => probeDurationMs(p)));
  const offsets = [];
  let running = 0;
  for (const ms of durations) {
    offsets.push(running / 1000);
    running += ms ?? 0;
  }

  // Chunk 0 alone: it seeds the speaker roster.
  const first = await transcribeChunk(chunkPaths[0], 0, {});
  const roster = new SpeakerRoster();
  const results = new Array(chunkPaths.length);
  results[0] = { index: 0, filename: path.basename(chunkPaths[0]), response: first };
  const firstSegments = segmentsOf(first).map((s) => ({ ...s, speaker: roster.resolve(s.speaker, 0) }));

  let known = { names: [], references: [] };
  if (useReferences && chunkPaths.length > 1) {
    known = await buildSpeakerReferences({ chunkPath: chunkPaths[0], segments: firstSegments, jobDir, fileId });
  }

  const rest = chunkPaths.slice(1);
  await parallelMap(rest, concurrency, async (chunkPath, i) => {
    const index = i + 1;
    const response = await transcribeChunk(chunkPath, index, known);
    results[index] = { index, filename: path.basename(chunkPath), response };
  });

  const segments = [];
  for (let index = 0; index < results.length; index += 1) {
    const chunkSegments = index === 0 ? firstSegments : segmentsOf(results[index].response)
      .map((s) => ({ ...s, speaker: roster.resolve(s.speaker, index) }));
    for (const s of chunkSegments) {
      segments.push({
        chunk: index,
        speaker: s.speaker,
        start: round(s.start + offsets[index]),
        end: round(s.end + offsets[index]),
        text: s.text,
      });
    }
  }

  return {
    duration_seconds: round(running / 1000),
    speakers: roster.list(),
    speaker_references: known.names,
    chunks: results,
    segments,
    text: segments.map((s) => s.text).join(" ").trim(),
  };
}

// Chunk 0's speakers become "speaker_N" (the roster). Later chunks return
// those names for anyone they matched to a reference clip; anything else (a
// fresh letter for a speaker the model couldn't match — either a 5th+ person
// beyond the 4-reference cap, or a brief interjection) is kept chunk-scoped as
// "other_<chunk>_<label>", because it may or may not be the same person as an
// unmatched speaker in another chunk.
class SpeakerRoster {
  constructor() {
    this.next = 1;
    this.seed = new Map();
    this.others = new Set();
  }
  resolve(label, chunk) {
    if (label == null) return "speaker_unknown";
    if (/^speaker_\d+$/.test(label)) return label;
    if (chunk === 0) {
      if (!this.seed.has(label)) this.seed.set(label, `speaker_${this.next++}`);
      return this.seed.get(label);
    }
    const name = `other_${chunk}_${label}`;
    this.others.add(name);
    return name;
  }
  list() {
    return [
      ...Array.from({ length: this.next - 1 }, (_, i) => `speaker_${i + 1}`),
      ...this.others,
    ];
  }
}

// The API accepts at most four reference speakers, so when chunk 0 has more,
// the four who talked the most win; each gets its longest clean segment.
async function buildSpeakerReferences({ chunkPath, segments, jobDir, fileId }) {
  const best = new Map();
  const talkTime = new Map();
  for (const s of segments) {
    const length = s.end - s.start;
    talkTime.set(s.speaker, (talkTime.get(s.speaker) ?? 0) + length);
    if (length < REF_MIN_SECONDS) continue;
    const current = best.get(s.speaker);
    if (!current || length > current.end - current.start) best.set(s.speaker, s);
  }
  const chosen = [...best.entries()]
    .sort((a, b) => talkTime.get(b[0]) - talkTime.get(a[0]))
    .slice(0, KNOWN_SPEAKER_LIMIT);
  if (best.size > KNOWN_SPEAKER_LIMIT) {
    logger.warn("audio.diarize.references.capped", {
      fileId,
      speakersInFirstChunk: best.size,
      limit: KNOWN_SPEAKER_LIMIT,
    });
  }
  const names = [];
  const references = [];
  for (const [speaker, s] of chosen) {
    const refPath = path.join(jobDir, `ref-${speaker}.mp3`);
    const length = Math.min(REF_MAX_SECONDS, s.end - s.start);
    await runCommand("ffmpeg", [
      "-y", "-hide_banner", "-loglevel", "error",
      "-ss", String(s.start), "-t", String(length),
      "-i", chunkPath,
      "-c:a", "libmp3lame", "-b:a", "64k",
      refPath,
    ]);
    const bytes = await readFile(refPath);
    names.push(speaker);
    references.push(`data:audio/mpeg;base64,${bytes.toString("base64")}`);
  }
  logger.info("audio.diarize.references", { fileId, speakers: names });
  return { names, references };
}

export function segmentsOf(response) {
  return (response?.segments ?? [])
    .filter((s) => typeof s?.text === "string")
    .map((s) => ({
      speaker: s.speaker ?? null,
      start: Number(s.start) || 0,
      end: Number(s.end) || 0,
      text: s.text.trim(),
    }))
    .filter((s) => s.text);
}

// Speaker-labelled transcript: one paragraph per run of consecutive segments
// from the same speaker, headed with the speaker and a timestamp.
export function diarizedMarkdown(segments, speakerNames = {}) {
  const blocks = [];
  let current = null;
  for (const s of segments) {
    if (current && current.speaker === s.speaker) {
      current.text += ` ${s.text}`;
      continue;
    }
    current = { speaker: s.speaker, start: s.start, text: s.text };
    blocks.push(current);
  }
  return blocks
    .map((b) => `**${speakerNames[b.speaker] ?? prettySpeaker(b.speaker)}** [${timestamp(b.start)}]\n${b.text}`)
    .join("\n\n");
}

function prettySpeaker(label) {
  const m = /^speaker_(\d+)$/.exec(label ?? "");
  if (m) return `Speaker ${m[1]}`;
  const o = /^other_(\d+)_(.+)$/.exec(label ?? "");
  if (o) return `Other speaker ${o[1]}${o[2]}`;
  return String(label ?? "Unknown");
}

function timestamp(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function round(n) {
  return Math.round(n * 100) / 100;
}

export async function parallelMap(items, concurrency, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}
