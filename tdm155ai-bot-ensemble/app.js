import bolt from "@slack/bolt";
import { config } from "./src/lib/config.js";
import { registerHandlers } from "./src/handlers/index.js";
import { runStartupHooks } from "./src/bots/index.js";

const { App } = bolt;

const app = new App({
  token: config.slack.botToken,
  signingSecret: config.slack.signingSecret,
  socketMode: true,
  appToken: config.slack.appToken,
});

registerHandlers(app);

await app.start(config.port);
app.logger.info("⚡️ tdm155ai-bot-ensemble is running (socket mode)");

await runStartupHooks({ client: app.client, config });
