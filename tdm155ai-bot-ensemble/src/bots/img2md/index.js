import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { config } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";
import { createQueue } from "../../lib/queue.js";
import { downloadSlackFile, uploadFileToThread, uploadedFiles } from "../../lib/slack/files.js";
import { errorMessage } from "../../lib/util.js";
import { recordImage } from "./ledger.js";

// img2md: an image posted in one of the designated channels gets a public Slack
// URL and a markdown embed line posted back into its thread. v1 of plan 003 —
// Slack's own public-URL sharing; the result is recorded in Airtable. The share call
// needs a *user* token (files:write) and the workspace setting "Allow file
// sharing via public links" turned on.
//
// Slack Connect: files hosted by the *other* org can't be shared by our user
// token (files.sharedPublicURL answers file_not_found). Reading them works
// with the bot token, so the fallback re-hosts a copy: download → upload the
// copy into the thread *as the user* (files.sharedPublicURL only works on files
// the calling user owns; a bot-owned copy answers file_not_found too) → share
// the copy. Costs a duplicate image in the thread; a Storage bucket (plan 003
// v2) would avoid that.

const IMAGE_MIME_RE = /^image\/(?:png|jpeg|gif|webp|heic|heif|avif|svg\+xml|bmp|tiff)$/i;
const IMAGE_FILETYPE_RE = /^(?:png|jpg|jpeg|gif|webp|heic|heif|avif|svg|bmp|tif|tiff)$/i;

const settings = config.img2md;
const REHOST_MAX_BYTES = 50 * 1024 * 1024;
const queue = createQueue("img2md");
// Our own user id, learned at startup, so the re-hosted copies we upload
// (which arrive as fresh image messages) are not processed again.
let botUserId = null;
// Copies we uploaded as the user look like ordinary user posts; remember their
// ids so they are not published a second time.
const rehostedCopies = new Set();

export default {
  name: "img2md",
  description: "images posted in the designated channels get a public URL + markdown embed line in the thread",
  events: {
    message: enqueueImageJobs,
  },
  async startup({ client }) {
    if (!settings.channels.length) return;
    const { user_id: userId } = await client.auth.test();
    botUserId = userId;
    logger.info("img2md.startup", { botUserId, channels: settings.channels });
  },
};

function enqueueImageJobs({ message, channelId, messageTs, threadTs, files, client, token }) {
  if (!settings.channels.includes(channelId)) return;
  if (!files.length) return;

  if (botUserId && (message?.user === botUserId || message?.bot_id)) {
    logger.info("img2md.message.skip", { channelId, messageTs, reason: "own_or_bot_message" });
    return;
  }

  if (!settings.userToken) {
    logger.warn("img2md.message.skip", { channelId, messageTs, reason: "SLACK_USER_TOKEN_missing" });
    return;
  }

  for (const file of files) {
    const context = { fileId: file.id, channelId, messageTs, threadTs };

    if ((botUserId && file.user === botUserId) || rehostedCopies.has(file.id)) {
      logger.info("img2md.file.skip", { ...context, reason: "own_upload" });
      continue;
    }
    if (!isImageFile(file)) {
      logger.info("img2md.file.skip", { ...context, reason: "not_image", mimetype: file.mimetype, filetype: file.filetype });
      continue;
    }
    if (!file.id || !channelId || !threadTs) {
      logger.warn("img2md.file.skip", { ...context, reason: "missing_slack_identifiers" });
      continue;
    }

    // Dedup by file ID: Slack re-emits the message (message_changed, and a
    // file_public-driven update after we share it), so the same image shows up
    // several times per post.
    const queued = queue.push(() => processImage({ file, client, token, context }), {
      key: file.id,
      onError: (error) => {
        logger.error("img2md.file.failed", { ...context, error: errorMessage(error) });
      },
    });

    logger.info(queued ? "img2md.file.queued" : "img2md.file.skip", {
      ...context,
      ...(queued ? {} : { reason: "already_scheduled" }),
    });
  }
}

async function processImage({ file, client, token, context }) {
  const startedAt = Date.now();
  // The copy's own message event can be queued before the upload resolves;
  // by the time this job runs the id is known, so check again here.
  if (rehostedCopies.has(file.id)) {
    logger.info("img2md.file.skip", { ...context, reason: "own_upload" });
    return;
  }
  logger.info("img2md.file.started", { ...context, name: file.name });

  let shared;
  try {
    shared = await sharePublicly({ client, fileId: file.id });
  } catch (shareError) {
    logger.info("img2md.share.failed", {
      ...context,
      error: errorMessage(shareError),
      slackError: shareError?.data?.error,
    });
    try {
      shared = await rehostAndShare({ file, client, token, context });
    } catch (error) {
      await replyInThread({
        client,
        context,
        text: `Couldn't make a public link for \`${file.name ?? file.id}\`: ${errorMessage(error)}`,
      });
      throw error;
    }
  }

  const url = makeSlackImageURL(shared.permalink, shared.permalink_public);
  const alt = altText(shared);
  const markdown = `![${alt}](${url})`;

  await replyInThread({
    client,
    context,
    text: `Markdown for embedding \`${shared.name ?? file.id}\`:\n\`\`\`\n${markdown}\n\`\`\``,
  });

  const recordId = await recordImage({ original: file, shared, context, url, markdown });

  logger.info("img2md.file.completed", {
    ...context,
    url,
    rehosted: shared.id !== file.id,
    airtableRecordId: recordId,
    elapsedMs: Date.now() - startedAt,
  });
}

// files.sharedPublicURL returns the file with permalink_public populated. If
// the file is already public the call errors with `already_public`; fall back
// to files.info, which carries the same fields.
async function sharePublicly({ client, fileId }) {
  try {
    const response = await client.files.sharedPublicURL({ token: settings.userToken, file: fileId });
    return response.file;
  } catch (error) {
    if (error?.data?.error !== "already_public") throw error;
    const response = await client.files.info({ token: settings.userToken, file: fileId });
    return response.file;
  }
}

// Download with the bot token (works across Slack Connect), upload the copy
// into the thread as the user (so the user owns it), then share the copy.
async function rehostAndShare({ file, client, token, context }) {
  let metadata = file;
  if (!(metadata.url_private_download ?? metadata.url_private)) {
    metadata = { ...file, ...(await client.files.info({ file: file.id })).file };
  }
  const downloadUrl = metadata.url_private_download ?? metadata.url_private;
  if (!downloadUrl) throw new Error("no download URL for the original file");

  const workDir = await mkdtemp(path.join(tmpdir(), "tdm155ai-img2md-"));
  try {
    const localPath = path.join(workDir, `copy${path.extname(metadata.name ?? "") || ".png"}`);
    logger.info("img2md.rehost.download", { ...context, expectedBytes: metadata.size });
    await downloadSlackFile({ url: downloadUrl, token, destination: localPath, maxBytes: REHOST_MAX_BYTES });

    const upload = await uploadFileToThread({
      client,
      channelId: context.channelId,
      threadTs: context.threadTs,
      file: await readFile(localPath),
      filename: metadata.name ?? `${file.id}.png`,
      title: metadata.title ?? metadata.name ?? file.id,
      comment: "Public copy (re-hosted here so it can be linked)",
      token: settings.userToken,
    });
    const copyId = uploadedFiles(upload)[0]?.id;
    if (!copyId) throw new Error("re-upload returned no file id");
    rehostedCopies.add(copyId);
    logger.info("img2md.rehost.uploaded", { ...context, copyId });

    // The upload completes asynchronously on Slack's side; wait for the copy
    // to have a permalink before sharing it.
    await waitForFile({ client, fileId: copyId });
    return sharePublicly({ client, fileId: copyId });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function waitForFile({ client, fileId, attempts = 8, delayMs = 750 }) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const { file } = await client.files.info({ file: fileId });
      if (file?.permalink) return file;
    } catch (error) {
      if (error?.data?.error !== "file_not_found") throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`re-hosted file ${fileId} never became available`);
}

async function replyInThread({ client, context, text }) {
  return client.chat.postMessage({
    channel: context.channelId,
    thread_ts: context.threadTs,
    text,
    unfurl_links: false,
    unfurl_media: false,
    parse: "none",
  });
}

// permalink_public is a slack-files.com page (https://slack-files.com/T-F-SECRET);
// the direct, embeddable form is files-pri/T-F/<filename>?pub_secret=SECRET.
// Undocumented but stable for years (Marlon's earlier show-your-work bot).
export function makeSlackImageURL(permalink, permalinkPublic) {
  if (!permalink || !permalinkPublic) {
    throw new Error("file is missing permalink or permalink_public");
  }
  const [team, fileId, ...secretParts] = permalinkPublic.split("slack-files.com/")[1].split("-");
  const secret = secretParts.join("-");
  const filename = permalink.split("/").pop();
  if (!team || !fileId || !secret || !filename) {
    throw new Error(`could not derive a public image URL from ${permalinkPublic}`);
  }
  return `https://files.slack.com/files-pri/${team}-${fileId}/${filename}?pub_secret=${secret}`;
}

function altText(file) {
  const fromTitle = file.title?.trim();
  if (fromTitle && fromTitle !== file.name) return fromTitle.replace(/[[\]]/g, "");
  const base = path.basename(file.name ?? "image", path.extname(file.name ?? ""));
  return base.replace(/[[\]]/g, "") || "image";
}

function isImageFile(file) {
  const extension = path.extname(file.name ?? "").slice(1);
  return IMAGE_MIME_RE.test(file.mimetype ?? "")
    || IMAGE_FILETYPE_RE.test(file.filetype ?? "")
    || IMAGE_FILETYPE_RE.test(extension);
}
