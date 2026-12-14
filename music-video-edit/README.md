---
title: Music video edit (script)
description: How the Live Like You Were Electric edit is built, and how to change it.
author: claude
---

# Live Like You Were Electric: the edit script

The video is built by `render2.mjs`: a Node.js script that drives ffmpeg. There is no timeline app; the edit is written as a list of shots.

## What you need

- Node.js and ffmpeg (both already installed on this computer).
- The four green-screen recordings in `C:\Users\avagi\Downloads\` (`hyper_a_…`, `hyper_b_…`, `hyper_c_…`, `hyper_d_…`). The script reads them from there.
- The scrapbook pages in `Development\tdm155ai-week-5\tracker\album\final\`.

Everything else is in this folder: the phone clips from the board (`board/`), the two songs (`song_*.wav`), titles (`gfx/`), the dock photo (`gfx2/`) and the small black-and-white screen clips (`scr2/`).

## Where to change things

| What | Where in `render2.mjs` |
|---|---|
| Which parts of each song play, and when it switches songs | `blocks` (line 27) |
| Every shot, block by block | `shots` (line 148); each block starts with a comment like `// 1 · She's Electric …` |
| Lip-sync offsets of the phone takes | `PH` (line 24) |

Each shot is one line: `[start, end, what to show]`. Start and end are **times in the song**, so the lip-sync stays right when you move things around:

- `o(n)` is an Oasis downbeat (bar number `n`, about 1.91 s per bar); `dM(n)` is a McGraw downbeat (3 s per bar).
- `phone("9f0bf3", 0.2)`: a phone clip from `board/`, starting 0.2 s into it.
- `phoneSync("cvs")`: a lip-synced phone take, lined up automatically from `PH`.
- `prog(284.0, "wide")`: the live green-screen composite at that time in the program recording (`hyper_b`). Use `"med"` or `"close"` to punch in.
- `progSync("med")`: the lightning duo, lip-synced.
- `room("cM1", { screens: [...] })` and `med("cM1")`: the white room with the keyed performance (wide, or punched in).
- `vert(...)`, `tri(...)`, `still(...)`, `fish(...)`, `flip(...)`: vertical clips, the three-up airport shot, photos, the dock, the scrapbook.

## Rendering

Open a terminal in this folder and run:

```
node render2.mjs all
```

This builds the soundtrack, renders every shot, adds the transitions and joins them into `live_like_you_were_electric_v2.mp4` (about 20–30 minutes). To re-render only some shots after a change: `node render2.mjs segs 12 13`, then `node render2.mjs links` and `node render2.mjs join`. Shot numbers are listed in `segs2.json` after the first run.

If you would rather edit by hand, DaVinci Resolve (free) works well: ask Claude for a Resolve timeline of this cut.
