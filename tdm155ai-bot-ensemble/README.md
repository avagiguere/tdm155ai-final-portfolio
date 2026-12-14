# tdm155ai-bot-ensemble

A Slack [Bolt for JavaScript](https://tools.slack.dev/bolt-js/) app for the **TDM 155AI** Slack workspace: two bots (image → markdown embed, audio/video → transcript) with **Airtable** as the backend. Forked in structure from [`the-hypomnesis-ensemble`](https://github.com/bok-learning-lab/the-hypomnesis-ensemble), minus the Supabase capture spine.

## What it does

- **`img2md/`** — post an image in a designated channel; the bot makes it public and replies in the thread with the `![alt](url)` markdown line. Images from the other side of a Slack Connect channel are re-hosted first. Each image becomes an Airtable record (with the image attached).
- **`transcriber/`** — post audio or video in a designated channel (or react with `:microphone:` anywhere the bot is); it is transcribed with speaker labels, cleaned up, uploaded to the thread as `.md` + `.json`, and recorded in Airtable.
- **`greeter/`** — say `hello ensemble`; it replies. Announces itself in the logging channel on boot.

See `docs/architecture.md` for the layering and `docs/airtable-schema.md` for the tables to create.

## Run it

```
pnpm install
cp .env.example .env
```

Fill in `.env` (Slack tokens, Airtable token + base, channel IDs, OpenAI key). ffmpeg and ffprobe must be on the PATH (`brew install ffmpeg`). Then:

```
pnpm dev
```

`scripts/transcribe-local.js <file>` runs the transcription core on a local file without Slack.

## Slack app setup

Socket mode, with these bot scopes: `chat:write`, `channels:history`, `groups:history`, `files:read`, `files:write`, `reactions:read`, `users:read`. Event subscriptions: `message.channels`, `message.groups`, `reaction_added`, `reaction_removed`. Plus one **user** scope, `files:write`, for the public-link call. The workspace must allow file sharing via public links.

## Deployment

Railway, as a Docker container built from the `Dockerfile` (ffmpeg included). Pushing `main` is the release step.
