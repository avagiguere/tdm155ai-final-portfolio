import { handleMessage } from "./message-handler.js";
import { handleReactionAdded, handleReactionRemoved } from "./reaction-handler.js";
import { messageListeners } from "../bots/index.js";

// One registration point for every Slack listener. `message` uses app.event
// (not app.message) deliberately so subtyped events — edits, deletes,
// file_share — arrive; bots wanting pattern-matched plain messages declare
// them in their `messages` map instead.
export function registerHandlers(app) {
  app.event("message", handleMessage);
  app.event("reaction_added", handleReactionAdded);
  app.event("reaction_removed", handleReactionRemoved);

  for (const { pattern, handler } of messageListeners()) {
    app.message(pattern, handler);
  }
}
