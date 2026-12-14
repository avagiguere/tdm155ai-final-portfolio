# Airtable schema

One base (`AIRTABLE_BASE_ID`), two tables. Create the fields by hand before running the bots; the app upserts on `FileId` with `typecast: true`, so single-select and number fields are filled from strings/numbers. Field names are fixed (they are the contract between the bots and the base); table names are configurable (`AIRTABLE_TRANSCRIPTS_TABLE`, `AIRTABLE_IMAGES_TABLE`).

## Transcripts (`AIRTABLE_TRANSCRIPTS_TABLE`, default `Transcripts`)

One record per source media file. `Status` is the queue: `pending` → `done` | `failed`.

| Field | Type | Written when |
|---|---|---|
| `FileId` | single line text (**primary**) | always — the Slack file id, the upsert key |
| `FileName`, `FileTitle`, `Mimetype` | single line text | always |
| `SizeBytes` | number | always |
| `SlackPermalink` | URL | always |
| `PostedBy` | single line text | always — Slack user id |
| `Channel`, `MessageTs` | single line text | always |
| `Provider`, `Model`, `PromptVersion` | single line text | always |
| `Status` | single select: `pending`, `done`, `failed` | always |
| `Error` | long text | failed (cleared otherwise) |
| `Title` | single line text | done — LLM title |
| `Tags` | single line text | done — comma-separated, from the cleanup pass frontmatter |
| `RecordedAt` | date (include time) | done — ISO 8601 |
| `RecordedAtSource` | single line text | done — `media_creation_time` / `slack_file_created` / `message_ts` |
| `DurationMs` | number | done |
| `Speakers` | single line text | done — comma-separated labels |
| `Transcript` | long text | done — the cleaned markdown (what goes to Slack), clamped to 100k chars |
| `RawText` | long text | done — provider text |
| `SegmentsJson` | long text | done — timed segments as JSON, clamped |
| `CompletedAt` | date (include time) | done |
| `MdFileId`, `JsonFileId` | single line text | after the thread uploads |
| `MdPermalink`, `JsonPermalink` | URL | after the thread uploads |

## Images (`AIRTABLE_IMAGES_TABLE`, default `Images`)

One record per published image, keyed on the original Slack file id.

| Field | Type | Notes |
|---|---|---|
| `FileId` | single line text (**primary**) | original Slack file id, the upsert key |
| `Name`, `Title` | single line text | |
| `PublicUrl` | URL | the direct `files.slack.com/files-pri/…?pub_secret=…` link |
| `Markdown` | long text | the `![alt](url)` line posted in the thread |
| `Image` | attachment | filled from `PublicUrl`; Airtable fetches and keeps its own copy |
| `Channel`, `MessageTs`, `PostedBy` | single line text | |
| `Rehosted` | checkbox | true when the original was foreign (Slack Connect) and a copy was uploaded |
| `CopyFileId` | single line text | the re-hosted copy's Slack file id, when `Rehosted` |
| `SlackPermalink` | URL | |
| `SlackFileJson` | long text | the Slack file object that was shared |

If a field is missing Airtable rejects the whole write (`UNKNOWN_FIELD_NAME`); the bots log it under `*.ledger.failed` and the Slack reply still goes out.
