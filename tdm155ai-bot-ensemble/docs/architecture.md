# Architecture

A Slack Bolt (JS) app in socket mode for the **TDM 155AI** workspace, descended from `the-hypomnesis-ensemble` (bok-learning-lab). Same layering, two bots, **Airtable** instead of Supabase.

```
app.js → src/handlers/ → src/bots/ → src/lib/
```

- **handlers/** own the Slack event layer: one registration point (`index.js`), `message` via `app.event` so subtyped events (file_share, message_changed) arrive, reactions, and pattern-matched `app.message` listeners declared by bots. Each handler normalizes once and dispatches to every bot subscribed to that event.
- **bots/** own the behavior. A bot is a folder + one line in the registry (`bots/index.js`); importing all bots at boot is the smoke check.
  - `transcriber/` — audio/video posted in any channel in `AUDIO_TRANSCRIPTION_CHANNEL`, or under the `:microphone:` reaction, is downloaded, split with ffmpeg, transcribed (OpenAI diarize by default), named, optionally cleaned by an LLM pass, uploaded to the thread as `.md` + `.json`, and recorded in Airtable (`ledger.js`).
  - `img2md/` — images posted in any channel in `SLACK_IMAGE_2_MD_CHANNEL` get a public Slack URL (`files.sharedPublicURL`, user token) and a `![alt](url)` line in the thread; foreign (Slack Connect) images are re-hosted as the user first. Recorded in Airtable (`ledger.js`).
  - `greeter/` — `hello ensemble` liveness reply + startup announcement in `SLACK_LOGGING_CHANNEL`.
- **lib/** — config (all env reads), one-line JSON logger, serialized dedup queue, Slack file I/O, ffmpeg spawn wrapper, and the Airtable client (`airtable.js`: plain fetch, upsert on `FileId`, null when unconfigured so the app runs Slack-only).

Airtable writes never block Slack replies: every ledger call swallows its own error under `*.ledger.failed`. Tables and fields: `airtable-schema.md`.

## Deployment

Railway, from the `Dockerfile` (`node:24-slim` + `ffmpeg`); `railway.json` pins one replica (the queues are in-process). Env values are service variables. Pushing `main` is the release step.
