import transcriber from "./transcriber/index.js";
import img2md from "./img2md/index.js";
import greeter from "./greeter/index.js";
import { logger } from "../lib/logger.js";
import { errorMessage } from "../lib/util.js";

// The registry: the explicit, ordered list of every bot in the ensemble.
// Adding a bot = adding a folder under src/bots/ and one line here; importing
// them all at module load doubles as the boot-time smoke check (a broken bot
// fails the process at startup, not on its first event).
export const bots = [transcriber, img2md, greeter];

// A bot is an object:
//   name        logging namespace and identity (required)
//   description one line for humans (required)
//   enabled     set false to turn the bot off without deleting it
//   blocking    events are awaited (and may throw) instead of fire-and-forget
//   events      { [slackEventName]: handler(ctx) }
//   messages    { [pattern]: boltMessageHandler } — app.message() listeners
//   startup     hook(ctx) run once after app.start()

export async function dispatch(eventName, ctx) {
  for (const bot of bots) {
    if (bot.enabled === false) continue;
    const handler = bot.events?.[eventName];
    if (!handler) continue;

    if (bot.blocking) {
      await handler(ctx);
    } else {
      try {
        await Promise.resolve(handler(ctx)).catch((error) => {
          logger.error(`${bot.name}.dispatch.failed`, { event: eventName, error: errorMessage(error) });
        });
      } catch (error) {
        logger.error(`${bot.name}.dispatch.failed`, { event: eventName, error: errorMessage(error) });
      }
    }
  }
}

export async function runStartupHooks(ctx) {
  for (const bot of bots) {
    if (bot.enabled === false || !bot.startup) continue;
    try {
      await bot.startup(ctx);
    } catch (error) {
      logger.error(`${bot.name}.startup.failed`, { error: errorMessage(error) });
    }
  }
}

export function messageListeners() {
  return bots
    .filter((bot) => bot.enabled !== false)
    .flatMap((bot) =>
      Object.entries(bot.messages ?? {}).map(([pattern, handler]) => ({ bot, pattern, handler })),
    );
}
