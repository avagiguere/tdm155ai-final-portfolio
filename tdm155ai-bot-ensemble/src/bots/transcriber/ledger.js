import { config } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";
import { airtable, upsertRecord, updateRecord, clampText } from "../../lib/airtable.js";
import { errorMessage } from "../../lib/util.js";

// The transcriber's writes to Airtable (table: AIRTABLE_TRANSCRIPTS_TABLE,
// default "Transcripts"; fields in docs/airtable-schema.md). One record per
// source file, keyed on FileId; the Status field is the queue
// (pending → done | failed).
//
// Nothing here blocks the Slack side: every call tolerates a missing client
// and swallows its own errors (logged under audio.ledger.failed), so an
// Airtable outage never stops a transcript reaching the thread.

export const PROMPT_VERSION = "1";

const settings = config.transcriber;
const table = () => config.airtable.transcriptsTable;

export async function markTranscriptPending({ metadata, context, model }) {
  if (!airtable) return null;
  try {
    return await upsertRecord("transcripts upsert (pending)", table(), {
      ...baseFields({ metadata, context, model }),
      Status: "pending",
      Error: null,
    });
  } catch (error) {
    logger.error("audio.ledger.failed", { step: "pending", fileId: metadata.id, error: errorMessage(error) });
    return null;
  }
}

export async function saveTranscript({ metadata, context, model, raw, transcript, markdown, naming, durationMs }) {
  if (!airtable) return null;
  try {
    return await upsertRecord("transcripts upsert (done)", table(), {
      ...baseFields({ metadata, context, model }),
      Status: "done",
      Title: naming?.title ?? null,
      Tags: tagsFrom(markdown)?.join(", ") ?? null,
      RecordedAt: naming?.recordedAtIso ?? null,
      RecordedAtSource: naming?.recordedAtSource ?? null,
      DurationMs: Number.isFinite(durationMs) ? durationMs : null,
      Speakers: Array.isArray(raw?.speakers) ? raw.speakers.join(", ") : null,
      Transcript: clampText(markdown),
      RawText: clampText(transcript),
      SegmentsJson: clampText(JSON.stringify(Array.isArray(raw?.segments) ? raw.segments : [])),
      Error: null,
      CompletedAt: new Date().toISOString(),
    });
  } catch (error) {
    logger.error("audio.ledger.failed", { step: "save", fileId: metadata.id, error: errorMessage(error) });
    return null;
  }
}

export async function markTranscriptFailed({ metadata, context, model, error }) {
  if (!airtable) return null;
  try {
    return await upsertRecord("transcripts upsert (failed)", table(), {
      ...baseFields({ metadata, context, model }),
      Status: "failed",
      Error: errorMessage(error),
    });
  } catch (ledgerError) {
    logger.error("audio.ledger.failed", { step: "failed", fileId: metadata.id, error: errorMessage(ledgerError) });
    return null;
  }
}

// After the thread uploads: point the record at the .md / .json Slack files.
export async function recordArtifacts({ transcriptId, artifacts }) {
  if (!airtable || !transcriptId) return;
  try {
    const fields = {};
    for (const { role, file } of artifacts) {
      if (!file?.id) continue;
      if (role === "md") {
        fields.MdFileId = file.id;
        fields.MdPermalink = file.permalink ?? null;
      }
      if (role === "json") {
        fields.JsonFileId = file.id;
        fields.JsonPermalink = file.permalink ?? null;
      }
    }
    if (!Object.keys(fields).length) return;
    await updateRecord("transcripts update (artifacts)", table(), transcriptId, fields);
  } catch (error) {
    logger.error("audio.ledger.failed", { step: "artifacts", transcriptId, error: errorMessage(error) });
  }
}

export { uploadedFiles } from "../../lib/slack/files.js";

function baseFields({ metadata, context, model }) {
  return {
    FileId: metadata.id,
    FileName: metadata.name ?? null,
    FileTitle: metadata.title ?? null,
    Mimetype: metadata.mimetype ?? null,
    SizeBytes: metadata.size ?? null,
    SlackPermalink: metadata.permalink ?? null,
    PostedBy: metadata.user ?? null,
    Channel: context?.channelId ?? null,
    MessageTs: context?.messageTs ?? null,
    Provider: settings.provider,
    Model: model ?? null,
    PromptVersion: PROMPT_VERSION,
  };
}

// `tags: ["a", "b"]` from the markdown frontmatter, when the cleanup pass wrote one.
function tagsFrom(markdown) {
  const front = markdown?.match(/^---\s*\n([\s\S]*?)\n---/);
  const line = front?.[1].split("\n").find((l) => /^tags:\s*\[/.test(l));
  if (!line) return null;
  const tags = line
    .replace(/^tags:\s*\[/, "")
    .replace(/\]\s*$/, "")
    .split(",")
    .map((t) => t.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
  return tags.length ? tags : null;
}
