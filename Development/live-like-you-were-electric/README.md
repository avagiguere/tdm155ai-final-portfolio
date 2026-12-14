# Live Like You Were Electric

A music video by Ava Giguere and Felicity for TDM 155AI, *Making Stuff in the Age of AI* (Harvard, fall 2026), Unit 2.

Two songs, two worlds: "She's Electric" (Oasis) for the young selves living a bucket list in Harvard Square, and "Live Like You Were Dying" (Tim McGraw) for a white room where they look back on it. The songs trade places six times, joined by 3-second mixes; the last switch is a VHS rewind.

**Watch:** [`videos/v5.mp4`](videos/v5.mp4) (5:36, the final cut). Every version is in [`videos/`](videos), oldest first.

## What's here

| Folder | What it is |
|---|---|
| `videos/` | Web copies (960×540) of every cut, v1 to v5, with a poster frame each. The 1080p masters are too big for GitHub and live in our OneDrive `videos/` folder. |
| `board/` | Our production board: plan, shot list, footage, scrapbook, video iterations, the link, music, lip-sync practice, mood board, credits. It's a claude.ai artifact; opened locally, the shared parts (tasks, footage, mood board) stay empty because they live in its online database. |
| `edit/` | The edit itself. `render5.mjs` builds v5 with ffmpeg: every shot, sync offset, effect and mix is a line in it. Earlier versions: `render.mjs` (v1), `render2.mjs` (v2), `render3.mjs` (v3/v4). |
| `album/` | The scrapbook builder: renders the spreads from our photos on the Canva template, and the page-flip video. |

### The edit scripts

- `align.mjs`, `fine.mjs`: find where each song plays in the shoot recordings (from the room audio) and the exact sync offsets.
- `chroma.mjs`, `winmatch.mjs`, `refine.mjs`, `clipsync.mjs`: the same for the phone clips, where the song played quietly on a phone.
- `selfsim.mjs`, `down.mjs`: song structure and beat grids (Oasis 125.5 BPM, McGraw 80 BPM).
- `lyrics.json`: caption slots with timings; the text is blank (song lyrics are copyrighted), and `render5.mjs captions` draws any lines typed in, in a style for each song (preview: `caption-styles.jpg`).
- `patch5.mjs`: the changes that turned v4 into v5.

The scripts read the source media from where it lives on our laptop (the Learning Lab recordings in `Downloads/`, the phone clips, the songs), none of which is in this repo, so they document the edit rather than run as-is. They need Node.js and ffmpeg.

## Credits

- **Music:** "She's Electric" by Oasis (written by Noel Gallagher; *(What's the Story) Morning Glory?*, Creation Records, 1995). "Live Like You Were Dying" by Tim McGraw (written by Tim Nichols and Craig Wiseman; Curb Records, 2004). Both are under copyright and used for a class project only.
- **Made by** Ava Giguere and Felicity, with friends (including Lily and Maya). Filmed in the Harvard Learning Lab, Harvard Square, the Harvard T station, Newbury Street and the airport. Home videos and photos from our families.
- **Edited by** Claude (Anthropic) with ffmpeg, from our notes on each version.
- **Green-screen backgrounds** were keyed live from videos and stock pages open in a browser during the shoot (skydiving POV footage, a Rocky Mountain climbing clip, a GoPro bull ride, an electricity screensaver, iStock and Adobe Stock pages, concert laser videos). They aren't separately licensed; the full list is on the board's Credits tab.

This repository is private. Please don't post the video publicly: both songs are copyrighted and YouTube's Content ID would flag them.
