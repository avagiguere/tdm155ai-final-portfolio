# Plan 001 — Triggers in the manifest; bots defined in Airtable

_Status: IDEA, not scheduled · Written: 2026-09-09 (from a conversation with Marlon; "I don't want to do this now, but note it as a possibility")_

Two related ideas, in order of dependency. The first is a refactor of what exists; the second builds on it.

## Part A — triggers live in the bot folder, as data

**Existing.** A bot manifest declares `events` and `messages` maps, but the conditions that make an event count (the channel list, the emoji name, the file-kind regexes, the transcriber's own fetch of the reacted-to message) are procedural checks inside each bot's handler code. `src/handlers/` is already a generic router.

**Proposal.** Replace `events`/`messages` with one `triggers` list. Each trigger is a type, a `match` block, and the function to run. Handlers stay, but become thin: normalize the Slack event into one context shape, evaluate every bot's triggers, call the matches.

```js
export default {
  name: "transcriber",
  description: "…",
  triggers: [
    { type: "file",     match: { kinds: ["audio", "video"], channels: settings.channels }, run: enqueueMedia },
    { type: "reaction", match: { emoji: settings.reaction, kinds: ["audio", "video"] },     run: enqueueMedia },
    { type: "command",  match: { name: "/transcribe" },                                      run: transcribeFromCommand },
  ],
  startup,
};
```

Matching rules (to become `docs/bot-manifest.md` when built):

- Trigger types: `file` (a message carrying files), `message` (text, matched by pattern), `reaction` (an emoji added to a post), `command` (a slash command), `mention` (the bot is at-mentioned).
- Every key inside `match` must pass; an omitted key means "any". A `file` trigger with `kinds` but no `channels` fires in every channel the bot is in.
- `channels` is a list; an empty list never matches (an unset env var means off, not everywhere).
- `kinds` use the shared vocabulary image / video / audio / pdf / other; the regexes that derive a kind move to one shared module.
- For `reaction` triggers the handler fetches the reacted-to message once and builds the same context a `file` trigger gets, so a bot's `run` sees one shape either way (today the transcriber does this by hand).
- `run` receives one context: normalized message, channel, timestamps, files with kinds, client, token, and for commands the ack/respond helpers.

Buys: each bot folder is the complete statement of what the bot listens for; the startup log can print a trigger table; a `/bots` command can list them live; adding a slash command is a manifest line. Costs: one refactor of the two bots plus a command handler (about a session); the subtle part is the reaction handler's thread-aware message fetch and its history scope.

Open (Marlon's call): whether `channels` belongs in the manifest or stays in config with the manifest referencing it; per-trigger vs per-bot `blocking`; whether slash commands are wanted at all yet.

## Part B — simple bots as Airtable rows, with a registered tool set

**The idea.** Bots simple enough to be "an image-prompt wrapper or a text-prompt wrapper" live as rows in an Airtable `Bots` table rather than as code. A set of standard tools (transcription, PDF handling, image description, web fetch, Airtable write) is registered in code and available to those bots. This mirrors OpenAI's current agent model — the Agents SDK's `Agent(name, instructions, model, tools)` with function tools — not the Assistants API, which shut down 2026-08-26.

**Shape.**

- Two kinds of bots, one manifest schema. Code bots stay folders under `src/bots/`. Data bots are `Bots` rows; at startup (and on `/bots reload` or a periodic refresh) each row becomes the same manifest object a folder exports. Handlers never learn which kind they dispatch to — which is why Part A's trigger schema matters: it is what serializes into Airtable columns.
- `Bots` row: name, enabled, trigger type + match fields (channels, emoji, pattern, command), kind (text prompt / image prompt / image generation), model, instructions, tools (multi-select of registered tool names), output mode (thread reply / file / target table), version stamp.
- `src/tools/` registry: each tool is `{ name, description, parameters (JSON schema), run(args, ctx) }`. That is the Responses API function-tool format, so code bots call tools directly and data bots hand them to the model with no translation.
- Runner for a data bot (< 100 lines): build the input from the Slack message (text; images by public URL; attachments via tools), call the Responses API with the row's instructions and tools, loop on tool calls, post the result to the thread, log the run to a `Runs` table with the bot version that ran.
- Use the Responses API directly for v1 rather than the Agents SDK; keep tool definitions SDK-compatible so handoffs/tracing can be added later.

**Effort.** Prompt wrappers with no tools ≈ a day; the tool loop ≈ another day; Airtable hot reload is trivial.

**Decide before building.**

- Who can edit `Bots` is who can change what a bot says to students. Airtable has no per-cell history beyond its revision log; the `Runs` log with a version stamp is the audit trail.
- Student posts flow straight into a data bot's prompt. Treat the instructions field as the trust boundary and keep student-facing bots' tool lists short.
- Per-bot cost ceilings, since a row can pick any model.

## Related: transcription model deprecation

OpenAI has deprecated `gpt-4o-transcribe` and `gpt-4o-transcribe-diarize` (shutdown 2027-02-26); replacements are `gpt-transcribe` and `gpt-live-transcribe`. Add the new model to `src/bots/transcriber/providers.js` before then — and port to the hypomnesis ensemble, which shares the module.
