import { config } from "../lib/config.js";
import { logger } from "../lib/logger.js";
import { normalizeMessageEvent } from "../lib/slack/message.js";
import { dispatch } from "../bots/index.js";

// The firehose: every message event, all subtypes (message_changed,
// message_deleted, file_share, …) — logged, normalized once, then dispatched
// to every bot subscribed to "message" (capture first, awaited).
export async function handleMessage({ event, client }) {
  logger.info("slack.message.received", { event });
  await dispatch("message", {
    event,
    ...normalizeMessageEvent(event),
    client,
    token: config.slack.botToken,
  });
}
