import { config } from "../../lib/config.js";
import { logger } from "../../lib/logger.js";

// Liveness: proves the socket-mode connection works end to end.
export default {
  name: "greeter",
  description: "liveness check ('hello ensemble') and the startup announcement",
  messages: {
    "hello ensemble": async ({ message, say }) => {
      await say(`the ensemble is listening, <@${message.user}>`);
    },
  },
  startup: async ({ client }) => {
    if (!config.slack.loggingChannel) return;
    try {
      await client.chat.postMessage({
        channel: config.slack.loggingChannel,
        text: "starting tdm155ai bot ensemble",
      });
    } catch (error) {
      if (error?.data?.error === "not_in_channel") {
        logger.warn("greeter.startup.not_in_channel", {
          channel: config.slack.loggingChannel,
          hint: "invite the bot to the logging channel",
        });
      } else {
        logger.error("greeter.startup.failed", {
          channel: config.slack.loggingChannel,
          error: error?.data?.error ?? error.message,
        });
      }
    }
  },
};
