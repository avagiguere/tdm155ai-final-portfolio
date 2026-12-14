# tdm155ai-week-4

TDM 155AI, week 4 (class of Wednesday, 2026-09-30): the forms of content. A list of lists (the screens our hours go to, the companies they pay, how the platforms sort what's on them, the most popular things in each medium, and memes), plus a small Next.js app that renders it.

- **`content/`**: the Markdown. One folder per group, one file per list. A new folder becomes a new group on the site; new files show up on refresh. `content/README.md` explains the frontmatter and how to embed players.
- **`nextjs/`**: the app. It reads `../content/` and displays exported image generations at `/gallery`.
- **`utils/`**: the image/text generation scripts from week 2, including OpenRouter and fal, reference images, batches, and model listers. See [the setup and remix commands](utils/README.md). Run these from the repo root; put this week's keys in the root `.env` using the empty `.env.example` template.

| URL | What |
| --- | --- |
| `/` | The list of lists: every group and every list, with what it counts, as of when, and how sure we are |
| `/gallery` | Generated images and meme remixes, with full-size viewing and downloads |
| `/<group>` | One group's lists |
| `/<group>/<list>` | One list: its facts, the table, any players, its sources |
| `/print` | Printables: any list on one Letter page (`/print/<group>/<list>`), a whole group, everything (`/print/all`), or the print set named in `content/README.md` (`/print/set`) |

## Embeds

Write a player like an image whose address is the page you'd share: `![Despacito](https://www.youtube.com/watch?v=kJQP7kiw5Fk)`. YouTube, Vimeo, Spotify, TikTok, Instagram, Apple Podcasts, Apple Music, SoundCloud, and Giphy become players (see `nextjs/lib/embeds.mjs`); any other `https` address shows as an image. Obsidian shows YouTube links written this way as players too.

## Run it

```sh
cd nextjs
pnpm install
pnpm dev
```

Open the localhost address it prints.

## Output gallery

Run `pnpm gallery:sync` from the repo root (or `nextjs/`) after generating images, then refresh `/gallery`. Starting the app or building it also runs the sync. It finds image runs under `output/`, including image batches, and copies PNG, JPEG, and WebP outputs into `nextjs/public/generated/` with a display manifest in `nextjs/data/gallery.json`. Request records, prompts, reference paths, and credentials are not exported.

Edit `nextjs/data/gallery-overrides.json` to give an image a title, description, and accessible alt text. Keys are paths relative to `output/`. Sync again to apply changes. Exported images and their manifest are intended to be committed with the app so the gallery also works on Vercel, where the ignored `output/` folder is absent. Sync is additive: removing a local generation does not remove its exported gallery entry. To unpublish an image, remove its manifest entry and corresponding public asset, and move its source run outside `output/` before syncing again.

**Live:** https://tdm155ai-week-4.vercel.app (Vercel project `tdm155ai-week-4` in process-black's projects, root directory `nextjs`, deploys on every push to `main`). Author commits as Process Black (`193248099+process-black@users.noreply.github.com`, set in this repo's git config) so Vercel builds them.

## Where this came from

The app is modeled on the SOC-STD 98to workshop app (`ll-26-27/socstd98to-20260928`) and the week 3 app (`tdm155ai/tdm155ai-week-3`): the same Inter type, light/dark tokens, docs layout, and `/print` surface. Planning for the week stays in the workbook, not here.
