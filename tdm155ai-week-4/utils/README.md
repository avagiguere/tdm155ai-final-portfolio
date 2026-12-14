# Generation tools from week 2

The same image and text generation scripts students used in `tdm155ai-week-2`, copied here on September 30 for the meme-remix activity. Run them from the week 4 repo root, outside `nextjs/`. They need Node 22.12 or newer and no additional npm packages. The Next.js app still has its own dependencies and commands in `nextjs/`.

## Set up this week's keys

If you do not already have a `.env` in this repo, copy the empty template:

```sh
cp .env.example .env
```

Open `.env` and fill in `OPENROUTER_API_KEY` and `FAL_API_KEY` with the new keys provided in class. If `.env` already exists, update it rather than replacing it. Keep keys out of prompts, pages, screenshots, and Slack. `.env`, `_media/`, and `output/` are ignored by Git; `.env.example` contains no keys.

## Find a model

List OpenRouter image models:

```sh
node utils/list-image-models.mjs
```

Or list fal image-editing endpoints:

```sh
node utils/list-fal-models.mjs --category image-to-image
```

Choose a model that accepts reference images and use its provider-specific ID in place of `MODEL_ID` below. Model availability and accepted parameters vary; the copied scripts' offline tests do not establish that a particular live model is currently available.

## Make a remix

Save a reference from the site's remixable memes page as a PNG, JPEG, or WebP in `_media/` (create that folder if needed). Replace `_media/meme.png` below with your actual filename.

Preview an OpenRouter request without sending it or using credits:

```sh
node utils/generate-image.mjs openrouter "Recreate this meme with sock puppets, preserving the composition and expressions" --model MODEL_ID --ref _media/meme.png --dry-run
```

Run the generation by removing `--dry-run`:

```sh
node utils/generate-image.mjs openrouter "Recreate this meme with sock puppets, preserving the composition and expressions" --model MODEL_ID --ref _media/meme.png
```

For fal, choose a reference-capable editing endpoint:

```sh
node utils/generate-image.mjs fal "Recreate this meme with sock puppets, preserving the composition and expressions" --model MODEL_ID --ref _media/meme.png
```

The fal adapter sends references as `image_urls` by default. For an endpoint that expects the singular `image_url`, add `--ref-field image_url`. Use `--help` to see the script's options. Each generation saves its images and request/response records in a new folder under `output/image/`. Run `pnpm gallery:sync` to copy generated images into the app's `/gallery` page, then refresh the page. App startup and builds also sync the gallery. See the root README for custom captions and deployment details.

## Other included tools

| Script | Purpose |
| --- | --- |
| `generate-text.mjs` | Generate text through the supported providers. |
| `batch-images.mjs` | Compare a text prompt across models and produce a local HTML gallery. Reference-image flags are not part of this batch command; use `generate-image.mjs --ref` for reference-based remixes. |
| `batch-text.mjs` | Compare text responses across models. |
| `list-openrouter-models.mjs`, `list-text-models.mjs` | Browse model catalogues. |
| `stills.mjs` | Extract video frames; requires ffmpeg and ffprobe. |

Optional package shortcuts mirror the direct commands: `pnpm image` runs `node utils/generate-image.mjs`, and `pnpm models` runs `node utils/list-image-models.mjs`.

Run the copied offline tests with:

```sh
node --test utils/test/*.test.mjs
```

## Provenance

The scripts and tests were copied unchanged from `apps/tdm155ai-week-2/utils/` in the workbook on September 30, 2026. The generation adapters originally came from the Learning Lab's `ai-lab-context-pack/utils/`; the model listers, batches, and stills tools were developed for week 2. This is a local copy, not an automatic sync. No credentials or generated media were copied.
