import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

// Streaming download of a Slack private file URL with a hard byte ceiling —
// checked against content-length before the transfer and enforced again on the
// wire. `wx` refuses to clobber an existing file (job dirs are always fresh).
export async function downloadSlackFile({ url, token, destination, maxBytes }) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    redirect: "follow",
  });

  if (!response.ok || !response.body) {
    throw new Error(`Slack download failed with HTTP ${response.status}`);
  }

  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error(`Slack download content-length ${contentLength} exceeds ${maxBytes}`);
  }

  let received = 0;
  const limiter = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length;
      if (received > maxBytes) {
        callback(new Error(`Slack download exceeded ${maxBytes} bytes`));
      } else {
        callback(null, chunk);
      }
    },
  });

  await pipeline(response.body, limiter, createWriteStream(destination, { flags: "wx" }));
  return received;
}

// Upload a buffer (or a file on disk via `path`) into a thread.
export async function uploadFileToThread({
  client,
  channelId,
  threadTs,
  file,
  path: filePath,
  filename,
  title,
  comment,
  altText,
  token,
}) {
  const body = file ?? (await readFile(filePath));
  return client.filesUploadV2({
    ...(token ? { token } : {}),
    channel_id: channelId,
    thread_ts: threadTs,
    file: body,
    filename,
    title,
    ...(altText ? { alt_text: altText } : {}),
    ...(comment ? { initial_comment: comment } : {}),
  });
}

// filesUploadV2 returns one completeUploadExternal response per upload, each
// with its own `files` array: { files: [ { files: [ { id, … } ] } ] }. Flatten
// to the file objects (tolerating the older flat shape).
export function uploadedFiles(result) {
  const groups = Array.isArray(result?.files) ? result.files : [];
  return groups.flatMap((g) => (Array.isArray(g?.files) ? g.files : g?.id ? [g] : []));
}
