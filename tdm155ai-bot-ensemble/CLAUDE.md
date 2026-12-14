# tdm155ai-bot-ensemble — project instructions for Claude

- Slack Bolt (JS, ESM, Node 24) app in socket mode for the TDM 155AI workspace. Two bots (`img2md`, `transcriber`) plus a greeter. Backend is **Airtable** (`src/lib/airtable.js`), never Supabase.
- Layering: `app.js → src/handlers/ → src/bots/ → src/lib/`. Handlers own the Slack event layer; bots own behavior; lib is shared. Adding a bot = a folder under `src/bots/` + one line in `src/bots/index.js`.
- All env reads live in `src/lib/config.js`. `.env` is gitignored; `.env.example` documents every var.
- Airtable writes go through `upsertRecord`/`updateRecord` and must never block a Slack reply — wrap them, log under `<bot>.ledger.failed`. Field names are the contract: `docs/airtable-schema.md`.
- pnpm only. Package manager is pinned in `package.json`.
- Git: authored as **mkuzmick** (`29003991+mkuzmick@users.noreply.github.com`) on branch `main`, org `tdm155ai`. Never push without Marlon — production is Railway and pushing is the release step. Agents commit locally; Marlon reviews, runs `pnpm dev`, pushes. The workbook (`mk-27`) bumps its submodule pointer only after the push.
- Origin: structure and most modules were copied from `bok-learning-lab/the-hypomnesis-ensemble` on 2026-09-09; when a shared module (queue, logger, ffmpeg, Slack file I/O, diarize, naming, providers) gains a fix in one repo, consider porting it to the other.
