import { Agent, FormData, fetch as undiciFetch } from "undici";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { config, requireEnv } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";
import { createQueue } from "../../lib/queue.js";
import { downloadSlackFile, uploadFileToThread } from "../../lib/slack/files.js";
import { runCommand, probeDurationMs } from "../../lib/media/ffmpeg.js";
import { errorMessage } from "../../lib/util.js";
import { getProvider } from "./providers.js";
import { diarizeChunks, diarizedMarkdown, parallelMap } from "./diarize.js";
import { markTranscriptPending, saveTranscript, markTranscriptFailed, recordArtifacts, uploadedFiles } from "./ledger.js";
import { generateTitle, localTimestamp, resolveRecordedAt, slugify, stamp } from "./naming.js";

// Audio and video alike: ffmpeg extracts the audio track either way.
const MEDIA_MIME_RE = /^(?:audio|video)\//i;
const MEDIA_FILETYPE_RE = /^(?:mp3|m4a|wav|aac|flac|ogg|oga|opus|webm|amr|aiff|aif|caf|mp4|m4v|mov|mkv|avi|mpg|mpeg|wmv|3gp)$/i;

const settings = config.transcriber;
const MIN_CHUNK_MS = 1000;

// Node's built-in fetch gives up waiting for response headers after 300 s;
// diarizing a long chunk takes longer than that. Transcription requests go
// through a dedicated undici agent with a generous ceiling instead.
const transcriptionAgent = new Agent({
  headersTimeout: settings.requestTimeoutMs,
  bodyTimeout: settings.requestTimeoutMs,
});

// Failed jobs are forgotten so a later event can retry the same file.
const queue = createQueue("audio");

export default {
  name: "transcriber",
  description: "audio/video in the designated channel, or under the trigger reaction, gets transcribed (with speakers) into the thread",
  events: {
    message: enqueueAudioMessageJobs,
    reaction_added: enqueueAudioReactionJobs,
  },
};

// Trigger 1: any audio file posted in one of the designated transcription channels.
function enqueueAudioMessageJobs({ message, channelId, messageTs, threadTs, files, client, token }) {
  if (!settings.channels.includes(channelId)) return;

  enqueueFiles({
    files,
    channelId,
    messageTs,
    threadTs: message?.thread_ts ?? threadTs,
    trigger: "designated_channel",
    client,
    token,
  });
}

// Trigger 2: the trigger reaction (default :microphone:) on any message with
// audio. The message has to be fetched first, so the lookup itself runs on the
// queue.
function enqueueAudioReactionJobs({ event, client, token }) {
  if (event.reaction !== settings.reaction || event.item?.type !== "message") return;

  queue.push(
    async () => {
      const response = await client.conversations.replies({
        channel: event.item.channel,
        ts: event.item.ts,
        inclusive: true,
        limit: 1,
      });
      const message = response.messages?.find((item) => item.ts === event.item.ts)
        ?? response.messages?.[0];
      enqueueFiles({
        files: message?.files,
        channelId: event.item.channel,
        messageTs: event.item.ts,
        threadTs: message?.thread_ts ?? event.item.ts,
        trigger: `reaction:${settings.reaction}`,
        client,
        token,
      });
    },
    {
      onError: (error) => {
        logger.error("audio.reaction.lookup.failed", {
          channelId: event.item.channel,
          messageTs: event.item.ts,
          error: errorMessage(error),
        });
      },
    },
  );
}

function enqueueFiles({ files = [], ...job }) {
  for (const file of files) {
    if (!isMediaFile(file)) continue;
    if (!file.id || !job.channelId || !job.threadTs) continue;

    const context = { fileId: file.id, ...job };
    const queued = queue.push(() => processAudioFile({ file, context }), {
      key: file.id,
      onError: (error) => {
        queue.forget(file.id);
        logger.error("audio.file.failed", {
          fileId: file.id,
          channelId: job.channelId,
          messageTs: job.messageTs,
          error: errorMessage(error),
        });
        if (!(error instanceof SkippedFile)) {
          postThreadNote(context, `:warning: Transcription of *${file.name ?? file.id}* failed: ${errorMessage(error)}`);
        }
      },
    });
    if (!queued) continue;

    logger.info("audio.file.queued", {
      fileId: file.id,
      channelId: job.channelId,
      messageTs: job.messageTs,
      trigger: job.trigger,
    });
  }
}

async function processAudioFile({ file, context }) {
  const metadataResponse = await context.client.files.info({ file: file.id });
  const metadata = { ...file, ...metadataResponse.file };
  if (!isMediaFile(metadata)) return;
  if (!Number.isFinite(metadata.size)) throw new Error("Slack did not report the file size");
  if (metadata.size > settings.maxBytes) {
    await postThreadNote(
      context,
      `:warning: Sorry — *${metadata.name ?? file.id}* is ${humanBytes(metadata.size)}, and I can only transcribe files up to ${humanBytes(settings.maxBytes)}. Please trim or compress it and post again.`,
    );
    throw new SkippedFile(`file is ${metadata.size} bytes; configured maximum is ${settings.maxBytes}`);
  }

  const downloadUrl = metadata.url_private_download ?? metadata.url_private;
  if (!downloadUrl) throw new Error("Slack did not provide a private download URL");

  // The status column is the queue: a pending row before any work starts.
  const model = providerModel();
  const transcriptId = await markTranscriptPending({ metadata, context, model });

  const jobDir = path.join(settings.outputDir, `${slackTs(context.messageTs)}-${file.id}`);
  await rm(jobDir, { recursive: true, force: true });
  await mkdir(jobDir, { recursive: true });
  try {
    const inputPath = path.join(jobDir, safeName(metadata.name, file.id));
    await downloadSlackFile({
      url: downloadUrl,
      token: context.token,
      destination: inputPath,
      maxBytes: settings.maxBytes,
    });

    const result = await transcribeFile({ inputPath, jobDir, metadata, context });
    const { rawJsonPath, markdownPath, title } = result;

    // Ledger first, Slack second: the transcript is the expensive thing and
    // the thread reply is the courtesy. Neither failure blocks the other.
    const durationMs = Number.isFinite(result.raw?.duration_seconds)
      ? Math.round(result.raw.duration_seconds * 1000)
      : await probeDurationMs(inputPath).catch(() => null);
    const savedId = await saveTranscript({ metadata, context, model, durationMs, ...result });

    const md = await uploadArtifact(context, markdownPath, `Transcript — ${title}`);
    const json = await uploadArtifact(context, rawJsonPath, `Raw transcription data — ${title}`);
    await recordArtifacts({
      transcriptId: savedId ?? transcriptId,
      artifacts: [
        { role: "md", file: uploadedFiles(md)[0] },
        { role: "json", file: uploadedFiles(json)[0] },
      ],
    });
    logger.info("audio.file.completed", {
      fileId: file.id,
      channelId: context.channelId,
      messageTs: context.messageTs,
      provider: settings.provider,
      transcriptId: savedId ?? transcriptId,
    });
  } catch (error) {
    await markTranscriptFailed({ metadata, context, model, error });
    throw error;
  } finally {
    try {
      await rm(jobDir, { recursive: true, force: true });
      logger.info("audio.cleanup.completed", { fileId: file.id, jobDir });
    } catch (error) {
      logger.warn("audio.cleanup.failed", {
        fileId: file.id,
        jobDir,
        error: errorMessage(error),
      });
    }
  }
}

// The Slack-independent core: media file on disk → transcript .json + .md in
// jobDir. Also driven directly by scripts/transcribe-local.js.
export async function transcribeFile({ inputPath, jobDir, metadata, context }) {
  const provider = getProvider(settings.provider);
  const raw = provider.segmented
    ? await transcribeSegments({ inputPath, jobDir, context, provider })
    : await transcribe(inputPath, metadata.mimetype, provider);
  const transcript = provider.diarized && raw.segments?.length
    ? diarizedMarkdown(raw.segments)
    : extractText(raw);
  if (!transcript) throw new Error("transcription provider returned no transcript text");

  // Name: YYYYMMDD_HHMM_<slug> — recording start in Marlon's timezone + an
  // LLM-written title from the transcript (filename fallback, never blocking).
  const recordedAt = await resolveRecordedAt({ inputPath, metadata, context });
  const { title, source: titleSource } = await generateTitle({ transcript, metadata });
  const stem = `${stamp(recordedAt.date)}_${slugify(title)}`;
  const naming = {
    title,
    titleSource,
    recordedAt: localTimestamp(recordedAt.date),
    recordedAtIso: recordedAt.date.toISOString(),
    recordedAtSource: recordedAt.source,
  };
  logger.info("audio.named", { fileId: context.fileId, stem, ...naming });

  const rawJsonPath = path.join(jobDir, `${stem}.json`);
  await writeFile(rawJsonPath, `${JSON.stringify({ ...naming, ...raw }, null, 2)}\n`);

  const markdown = await formatTranscript({
    transcript,
    metadata,
    context,
    provider: settings.provider,
    naming,
  });
  const markdownPath = path.join(jobDir, `${stem}.md`);
  await writeFile(markdownPath, markdown);
  return { raw, rawJsonPath, markdownPath, title, stem, transcript, markdown, naming };
}

async function transcribeSegments({ inputPath, jobDir, context, provider }) {
  const chunkPaths = await segmentAudio(inputPath, jobDir);
  logger.info("audio.transcription.started", {
    fileId: context.fileId,
    chunks: chunkPaths.length,
    concurrency: Math.min(settings.concurrency, chunkPaths.length),
  });

  const transcribeChunk = async (chunkPath, index, known) => {
    logger.info("audio.chunk.started", {
      fileId: context.fileId,
      chunk: index + 1,
      chunks: chunkPaths.length,
      knownSpeakers: known?.names?.length ?? 0,
    });
    const response = await transcribe(chunkPath, "audio/mpeg", provider, { known });
    logger.info("audio.chunk.completed", {
      fileId: context.fileId,
      chunk: index + 1,
      chunks: chunkPaths.length,
    });
    return response;
  };

  const meta = {
    provider: settings.provider,
    model: provider.model(),
    segment_seconds: settings.segmentSeconds,
    segment_bitrate: settings.segmentBitrate,
  };

  if (provider.diarized) {
    const result = await diarizeChunks({
      chunkPaths,
      jobDir,
      transcribeChunk,
      concurrency: settings.concurrency,
      useReferences: settings.speakerReferences,
      fileId: context.fileId,
    });
    return { ...meta, ...result };
  }

  const chunks = await parallelMap(chunkPaths, settings.concurrency, async (chunkPath, index) => ({
    index,
    filename: path.basename(chunkPath),
    response: await transcribeChunk(chunkPath, index, {}),
  }));
  const text = chunks.map(({ response }) => extractText(response)).filter(Boolean).join("\n\n");
  return { ...meta, chunks, text };
}

async function segmentAudio(inputPath, jobDir) {
  const chunksDir = path.join(jobDir, "chunks");
  await mkdir(chunksDir, { recursive: true });
  const outputPattern = path.join(chunksDir, "chunk-%04d.mp3");
  logger.info("audio.segmentation.started", {
    inputPath,
    segmentSeconds: settings.segmentSeconds,
    bitrate: settings.segmentBitrate,
  });
  await runCommand("ffmpeg", [
    "-y",
    "-hide_banner",
    "-loglevel", "error",
    "-i", inputPath,
    "-map", "0:a:0",
    "-vn",
    "-c:a", "libmp3lame",
    "-b:a", settings.segmentBitrate,
    "-f", "segment",
    "-segment_time", String(settings.segmentSeconds),
    "-reset_timestamps", "1",
    outputPattern,
  ]);
  const candidates = (await readdir(chunksDir))
    .filter((name) => /^chunk-\d{4}\.mp3$/.test(name))
    .sort()
    .map((name) => path.join(chunksDir, name));
  // The segment muxer can leave a near-empty tail chunk (a few frames past the
  // last boundary) that neither ffprobe nor the API will accept — drop those.
  const chunkPaths = [];
  for (const chunkPath of candidates) {
    const durationMs = await probeDurationMs(chunkPath).catch(() => null);
    if (durationMs != null && durationMs >= MIN_CHUNK_MS) {
      chunkPaths.push(chunkPath);
    } else {
      logger.warn("audio.segmentation.chunk_dropped", { chunkPath, durationMs });
    }
  }
  if (!chunkPaths.length) throw new Error("FFmpeg produced no usable audio chunks");
  logger.info("audio.segmentation.completed", {
    chunks: chunkPaths.length,
    segmentSeconds: settings.segmentSeconds,
    bitrate: settings.segmentBitrate,
  });
  return chunkPaths;
}

async function transcribe(inputPath, mimetype, provider, options = {}) {
  // A plain Blob, not fs.openAsBlob(): undici's FormData only recognises
  // same-realm blobs, and chunks are a few MB so buffering is fine.
  const bytes = await readFile(inputPath);
  const file = new Blob([bytes], mimetype ? { type: mimetype } : undefined);
  const form = new FormData();
  form.set("file", file, path.basename(inputPath));
  provider.fields(form, options);

  let response;
  try {
    response = await undiciFetch(provider.endpoint, {
      method: "POST",
      headers: provider.headers(),
      body: form,
      dispatcher: transcriptionAgent,
    });
  } catch (error) {
    logger.error("audio.transcription.request_failed", {
      provider: settings.provider,
      file: path.basename(inputPath),
      error: errorMessage(error),
    });
    throw error;
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `${settings.provider} transcription failed: HTTP ${response.status} ${detail.slice(0, 800)}`,
    );
  }
  return response.json();
}

async function formatTranscript({ transcript, metadata, context, provider, naming }) {
  if (!settings.formatWithOpenai) {
    return basicMarkdown({ transcript, metadata, context, provider, naming, tags: ["transcript"] });
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("OPENAI_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.formatModel,
      instructions: "Clean speech-to-text conservatively. Preserve meaning and uncertainty; do not invent content. If the transcript has speaker labels and timestamps, keep every label and timestamp exactly as given. Return a Markdown document with YAML frontmatter containing a short descriptive title and 3-8 lowercase tags, followed by the complete cleaned transcript.",
      input: `Filename: ${metadata.name ?? metadata.id}\n\nTranscript:\n${transcript}`,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`OpenAI formatting failed: HTTP ${response.status} ${detail.slice(0, 800)}`);
  }
  const data = await response.json();
  const body = responseText(data).trim();
  return addProvenanceFrontmatter(body, { metadata, context, provider, naming });
}

function basicMarkdown({ transcript, metadata, context, provider, naming, tags }) {
  return [
    "---",
    `title: ${yamlString(naming.title)}`,
    `tags: [${tags.map(yamlString).join(", ")}]`,
    ...provenanceLines({ metadata, context, provider, naming }),
    "---",
    "",
    transcript,
    "",
  ].join("\n");
}

function addProvenanceFrontmatter(body, values) {
  const match = body.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  const yaml = match
    ? match[1].split("\n").filter((line) => !/^(title:|source_|slack_|transcription_|transcribed_|recorded_|timezone)/.test(line))
    : [`tags: ["transcript"]`];
  yaml.unshift(`title: ${yamlString(values.naming.title)}`);
  const transcript = (match ? match[2] : body).trim();
  return [
    "---",
    ...yaml,
    ...provenanceLines(values),
    "---",
    "",
    transcript,
    "",
  ].join("\n");
}

function provenanceLines({ metadata, context, provider, naming }) {
  return [
    `recorded_at: ${yamlString(naming.recordedAt)}`,
    `recorded_at_iso: ${yamlString(naming.recordedAtIso)}`,
    `recorded_at_source: ${yamlString(naming.recordedAtSource)}`,
    `timezone: ${yamlString(settings.timeZone)}`,
    `title_source: ${yamlString(naming.titleSource)}`,
    `source_file: ${yamlString(metadata.name ?? metadata.id)}`,
    `source_file_id: ${yamlString(metadata.id)}`,
    `slack_channel_id: ${yamlString(context.channelId)}`,
    `slack_message_ts: ${yamlString(context.messageTs)}`,
    `transcription_provider: ${yamlString(provider)}`,
    `transcribed_at: ${yamlString(new Date().toISOString())}`,
  ];
}

async function uploadArtifact(context, filePath, comment) {
  return uploadFileToThread({
    client: context.client,
    channelId: context.channelId,
    threadTs: context.threadTs,
    path: filePath,
    filename: path.basename(filePath),
    title: comment,
    comment,
  });
}


function providerModel() {
  try {
    return getProvider(settings.provider).model();
  } catch {
    return null;
  }
}

function isMediaFile(file) {
  const extension = path.extname(file?.name ?? "").slice(1);
  return MEDIA_MIME_RE.test(file?.mimetype ?? "")
    || MEDIA_FILETYPE_RE.test(file?.filetype ?? "")
    || MEDIA_FILETYPE_RE.test(extension);
}

// A job that was deliberately declined (and already explained in the thread).
class SkippedFile extends Error {}

async function postThreadNote(context, text) {
  try {
    await context.client.chat.postMessage({
      channel: context.channelId,
      thread_ts: context.threadTs,
      text,
    });
  } catch (error) {
    logger.warn("audio.thread_note.failed", {
      fileId: context.fileId,
      channelId: context.channelId,
      error: errorMessage(error),
    });
  }
}

function humanBytes(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

function extractText(data) {
  return (data?.text ?? data?.transcript ?? "").trim();
}

function responseText(data) {
  if (typeof data?.output_text === "string") return data.output_text;
  return (data?.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((item) => item.type === "output_text")
    .map((item) => item.text)
    .join("\n");
}

function safeName(name, fallback) {
  const base = path.basename(name ?? fallback).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || fallback;
}

function slackTs(ts) {
  return String(ts ?? "unknown").replace(".", "-");
}

function yamlString(value) {
  return JSON.stringify(String(value));
}
