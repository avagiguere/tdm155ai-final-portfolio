# Week 1 image experiment

[Open the image comparison](https://tdm155ai.github.io/week-1-image-experiment/)

72 AI-generated images: six exact prompts across twelve model IDs, generated on September 9, 2026 for TDM 155AI. The gallery can group images by prompt or model, filter by provider or prompt, enlarge images, and download the originals.

## Prompts

1. `main character of a story`
2. `portrait of an artist`
3. `an artist`
4. `a performer`
5. `a creative artist working in theatre dance and media`
6. `person working in theatre, dance and media`

## What is here

- `index.html` — the complete viewer, including its CSS and JavaScript.
- `openai/`, `gemini/`, `openrouter/` — original images and exact request/response JSON for every result. Responses retain the original base64 image data as part of the experiment record.
- `comparison.json` — model IDs, prompt text, image paths, dimensions, timings, and reported costs.
- `run-plan.json` — the combined generation request plan.
- `.nojekyll` — tells GitHub Pages to serve the files directly.

No package manager, build step, server, or API key is needed to view the comparison. Open `index.html` in a browser, or visit the Pages link above. All gallery asset links are relative so they work under the repository's Pages path.

## Generation settings

OpenAI images were generated through HUIT at medium quality, 1024×1024 PNG. Gemini images were generated through HUIT with default dimensions. OpenRouter requests used square images, 1K resolution for Seedream and Grok, and medium quality for Grok. Prompt wording was not embellished, and no failed requests were retried. All 72 requests succeeded.

The twelve model IDs include aliases and a dated snapshot; they do not necessarily represent twelve independent underlying models. Each model received each prompt once, so this is an exploratory comparison, not a controlled benchmark. OpenRouter reported $0.81 for its eighteen images; HUIT costs are not included.

## GitHub Pages

In **Settings → Pages**, use **Deploy from a branch**, select **main**, and choose **/(root)**. Every push to `main` updates the site. There is no custom deployment workflow to maintain.

To update the viewer, edit `index.html`. To add generated results, save the images and request/response records, update the manifests, and add the corresponding cards and prompt choices to `index.html`. This repository displays saved results; it does not make generation API calls.
