import path from "node:path";
import { config, requireEnv } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";
import { runCommand } from "../../lib/media/ffmpeg.js";
import { errorMessage } from "../../lib/util.js";

const settings = config.transcriber;

// Transcript artifacts are named YYYYMMDD_HHMM_<slug> in Marlon's timezone:
// the time is the recording's own start where the media carries one, and the
// slug is a short LLM-written title from the transcript text.

// Recording start, best source first: the media's creation_time tag (often the
// export time rather than the true start — recorded as such), then Slack's
// file `created`, then the message ts. Returns { date, source }.
export async function resolveRecordedAt({ inputPath, metadata, context }) {
  const tag = await probeCreationTime(inputPath);
  if (tag) return { date: tag, source: "media_creation_time" };
  if (Number.isFinite(metadata?.created) && metadata.created > 0) {
    return { date: new Date(metadata.created * 1000), source: "slack_file_created" };
  }
  const ts = Number(context?.messageTs);
  if (Number.isFinite(ts) && ts > 0) {
    return { date: new Date(ts * 1000), source: "slack_message_ts" };
  }
  return { date: new Date(), source: "transcribed_at" };
}

async function probeCreationTime(inputPath) {
  try {
    const { stdout } = await runCommand("ffprobe", [
      "-v", "error",
      "-show_entries", "format_tags=creation_time",
      "-of", "default=noprint_wrappers=1:nokey=1",
      inputPath,
    ]);
    const value = stdout.trim();
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

// "20260817_1608" in the configured timezone.
export function stamp(date, timeZone = settings.timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.year}${parts.month}${parts.day}_${hour}${parts.minute}`;
}

// Local-time ISO-ish string for frontmatter, e.g. "2026-08-17 16:08 EDT".
export function localTimestamp(date, timeZone = settings.timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: "short",
  }).format(date).replace(",", "");
}

// Short descriptive title from the opening of the transcript. Never throws:
// falls back to the source filename so naming can't block the upload.
export async function generateTitle({ transcript, metadata }) {
  const fallback = humanize(path.parse(metadata?.name ?? "transcript").name);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireEnv("OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: settings.titleModel,
        instructions: "You name transcripts of recorded conversations. Reply with only a title: 3 to 7 words, plain text, no quotes, no trailing punctuation, specific to what is actually discussed (topics, activity, decisions) rather than generic like 'meeting' or 'conversation'.",
        input: `Filename: ${metadata?.name ?? "unknown"}\n\nTranscript excerpts (beginning, middle, end):\n${sample(transcript, settings.titleSampleChars)}`,
      }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} ${(await response.text().catch(() => "")).slice(0, 300)}`);
    const data = await response.json();
    const title = responseText(data).trim().split("\n")[0].replace(/^["'“”]+|["'“”.]+$/g, "").trim();
    if (!title || title.length > 120) throw new Error(`unusable title: ${JSON.stringify(title)}`);
    return { title, source: "llm" };
  } catch (error) {
    logger.warn("audio.title.failed", { file: metadata?.name, error: errorMessage(error) });
    return { title: fallback, source: "filename" };
  }
}

// Openings are usually small talk, so sample three evenly spaced windows.
function sample(text, total) {
  if (text.length <= total) return text;
  const windowSize = Math.floor(total / 3);
  const starts = [0, Math.floor((text.length - windowSize) / 2), text.length - windowSize];
  return starts.map((at) => text.slice(at, at + windowSize)).join("\n\n[…]\n\n");
}

export function slugify(text, maxLength = 60) {
  const slug = String(text)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= maxLength) return slug || "transcript";
  const cut = slug.slice(0, maxLength);
  return cut.slice(0, cut.lastIndexOf("-") > 20 ? cut.lastIndexOf("-") : maxLength) || "transcript";
}

function humanize(stem) {
  return stem.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || "Transcript";
}

function responseText(data) {
  if (typeof data?.output_text === "string") return data.output_text;
  return (data?.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((item) => item.type === "output_text")
    .map((item) => item.text)
    .join("\n");
}
