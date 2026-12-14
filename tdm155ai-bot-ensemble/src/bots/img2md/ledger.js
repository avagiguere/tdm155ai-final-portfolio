import { config } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";
import { airtable, upsertRecord } from "../../lib/airtable.js";
import { errorMessage } from "../../lib/util.js";

// One Airtable record per published image (table: AIRTABLE_IMAGES_TABLE,
// default "Images"; fields in docs/airtable-schema.md), keyed on the original
// Slack file id. The `Image` attachment field is filled from the public URL —
// Airtable fetches and stores its own copy, so the record survives even if
// the Slack link later dies. Never blocks the thread reply.
export async function recordImage({ original, shared, context, url, markdown }) {
  if (!airtable) return null;
  try {
    return await upsertRecord("images upsert", config.airtable.imagesTable, {
      FileId: original.id,
      Name: shared.name ?? original.name ?? null,
      Title: shared.title ?? original.title ?? null,
      PublicUrl: url,
      Markdown: markdown,
      Image: [{ url, filename: shared.name ?? original.name ?? `${original.id}.png` }],
      Channel: context.channelId ?? null,
      MessageTs: context.messageTs ?? null,
      PostedBy: original.user || shared.user || null,
      Rehosted: shared.id !== original.id,
      CopyFileId: shared.id !== original.id ? shared.id : null,
      SlackPermalink: original.permalink ?? shared.permalink ?? null,
      SlackFileJson: JSON.stringify(shared, null, 2),
    });
  } catch (error) {
    logger.error("img2md.ledger.failed", { fileId: original.id, error: errorMessage(error) });
    return null;
  }
}
