import "dotenv/config";
import path from "node:path";

// All env reads live here, grouped per bot/feature, resolved once at import.
// Nothing else in the app should touch process.env (long-running process:
// throw, never process.exit).

export function requireEnv(name, hint) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required env var: ${name}.${hint ? ` ${hint}` : ""} See .env.example.`,
    );
  }
  return value;
}

export function getEnv(name) {
  return process.env[name] || undefined;
}

// "C1,C2, C3" → ["C1", "C2", "C3"]; unset → [].
export function channelList(value) {
  return (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const nodeEnv = process.env.NODE_ENV?.toLowerCase();

export const config = {
  nodeEnv,
  prettyLogs: nodeEnv === "dev" || nodeEnv === "development",
  port: process.env.PORT || 3000,
  slack: {
    botToken: getEnv("SLACK_BOT_TOKEN"),
    signingSecret: getEnv("SLACK_SIGNING_SECRET"),
    appToken: getEnv("SLACK_APP_TOKEN"),
    // xoxp- user token; only files.sharedPublicURL and the re-host upload (img2md) need it.
    userToken: getEnv("SLACK_USER_TOKEN"),
    loggingChannel: getEnv("SLACK_LOGGING_CHANNEL"),
  },
  airtable: {
    token: getEnv("AIRTABLE_API_TOKEN"),
    baseId: getEnv("AIRTABLE_BASE_ID"),
    transcriptsTable: process.env.AIRTABLE_TRANSCRIPTS_TABLE || "Transcripts",
    imagesTable: process.env.AIRTABLE_IMAGES_TABLE || "Images",
  },
  transcriber: {
    // Comma-separated list of channel IDs; media posted in any of them transcribes automatically.
    channels: channelList(getEnv("AUDIO_TRANSCRIPTION_CHANNEL")),
    reaction: process.env.AUDIO_TRANSCRIPTION_REACTION || "microphone",
    outputDir: path.resolve(process.env.AUDIO_TRANSCRIPTION_DIR || "_temp/transcriptions"),
    provider: process.env.AUDIO_TRANSCRIPTION_PROVIDER || "openai-diarize",
    maxBytes: positiveInteger(process.env.AUDIO_TRANSCRIPTION_MAX_BYTES, 2 * 1024 * 1024 * 1024),
    segmentSeconds: positiveInteger(process.env.AUDIO_SEGMENT_SECONDS, 10 * 60),
    requestTimeoutMs: positiveInteger(process.env.AUDIO_REQUEST_TIMEOUT_MS, 30 * 60 * 1000),
    segmentBitrate: process.env.AUDIO_SEGMENT_BITRATE || "64k",
    concurrency: positiveInteger(process.env.AUDIO_TRANSCRIPTION_CONCURRENCY, 4),
    openaiModel: process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-4o-transcribe",
    openaiDiarizeModel: process.env.OPENAI_DIARIZE_MODEL || "gpt-4o-transcribe-diarize",
    speakerReferences: process.env.AUDIO_DIARIZE_SPEAKER_REFERENCES !== "false",
    formatWithOpenai: process.env.AUDIO_FORMAT_WITH_OPENAI === "true",
    formatModel: process.env.OPENAI_FORMAT_MODEL || "gpt-5.6-luna",
    titleModel: process.env.OPENAI_TITLE_MODEL || process.env.OPENAI_FORMAT_MODEL || "gpt-5.6-luna",
    titleSampleChars: positiveInteger(process.env.AUDIO_TITLE_SAMPLE_CHARS, 4000),
    timeZone: process.env.AUDIO_TIMEZONE || "America/New_York",
  },
  img2md: {
    // Comma-separated channel IDs; images posted there get a public URL + markdown line.
    channels: channelList(getEnv("SLACK_IMAGE_2_MD_CHANNEL")),
    userToken: getEnv("SLACK_USER_TOKEN"),
  },
};
