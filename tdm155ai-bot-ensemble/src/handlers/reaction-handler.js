import { config } from "../lib/config.js";
import { dispatch } from "../bots/index.js";

export async function handleReactionAdded({ event, client }) {
  await dispatch("reaction_added", {
    event,
    client,
    token: config.slack.botToken,
  });
}

export async function handleReactionRemoved({ event, client }) {
  await dispatch("reaction_removed", {
    event,
    client,
    token: config.slack.botToken,
  });
}
