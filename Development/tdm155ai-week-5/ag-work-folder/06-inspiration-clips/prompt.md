First read `C:\Users\avagi\OneDrive\tdm155ai - ava giguere\Development\tdm155ai-week-5\ag-work-folder\_shared-context.md` (project context and rules; follow the STRICT no-lyrics rule) and then these files in the same repo, which hold what is already known: `docs/ai-research/source-videos-breakdown.md` (timestamped breakdown of both original videos), `docs/ai-research/two-song-music-videos-and-story.md` (reference videos), `docs/how-to/treatment-and-shot-list.md` (the plan and shot list), and the how-tos in `docs/how-to/` (they mention tutorials and techniques).

# Agent 06: Inspiration clips to replicate, verified

Task: build a verified list of YouTube videos (and a few non-YouTube links if clearly better) that Ava and Felicity can watch and copy for each component of their video. This list feeds a planning tool, where each item becomes a card linking to YouTube at the exact moment.

Categories (aim for 35–45 items total):
1. `original-mcgraw`: 8–10 timestamped moments from the official "Live Like You Were Dying" video (`_9TShlMkQnc`): the floating stool, the floating screens, the final-chorus collage, the bridge, the white void look, close-ups, etc. Use the breakdown doc's timestamps.
2. `original-oasis`: 6–8 timestamped moments from the official "She's Electric" lyric video (`h9JZWhjQDvc`): lightning on the hook, tumbling frames, TV walls, clocks, typography changes, the eye badge, etc.
3. `walk-and-attitude`: Britpop swagger/sunglasses/walking-performance references (e.g., The Verve "Bitter Sweet Symphony", Oasis "Wonderwall" or "Don't Look Back in Anger", Blur, etc.).
4. `flash-mob`: 3–4 real flash mob or group-dance videos that are small-scale enough to copy (and what to copy from each).
5. `levitation`: tutorials for the floating/levitation chair trick (green-screen or clean-plate method).
6. `green-screen`: 2–3 beginner green screen lighting and keying tutorials (prefer DaVinci Resolve and CapCut).
7. `pip-grid`: tutorials for picture-in-picture or video collage / grid layouts.
8. `electric-fx`: tutorials for lightning, electric glow, glitch or RGB-split effects synced to music (Resolve, CapCut, Premiere or After Effects).
9. `color-transition`: black-and-white to color transitions (film examples and editing tutorials), plus old-film/vintage looks.
10. `match-cut`: object-toss or match-cut transition tutorials or famous examples (the list tossed from one world into the other).
11. `collage-animation`: cut-out/photo-collage animation tutorials (Terry Gilliam style) and photo-album flip animations.
12. `lip-sync`: tips for lip-syncing in music videos.
13. `music-edit`: tutorials for cutting/joining two songs or making a transition between songs with different tempos (Audacity or Resolve Fairlight), and stem separation.
14. `story`: the 4–6 story references from the story doc (e.g., Johnny Cash "Hurt", Lukas Graham "7 Years"), with what to take from each.

VERIFY every YouTube ID: fetch `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json` with WebFetch. It returns the real title and channel if the video exists; drop any ID that fails. Use WebSearch to find candidates. Prefer official uploads and well-known channels. For timestamps outside the original videos, give a start time only if you could verify it (e.g., from the video description's chapters or a transcript); otherwise use 0 and say "watch whole".

Output: write `C:\Users\avagi\OneDrive\tdm155ai - ava giguere\Development\tdm155ai-week-5\ag-work-folder\06-inspiration-clips\clips.json`, an array of objects:
`{ "id": "<youtube id or empty>", "url": "<full link; for YouTube include &t=<seconds>s when start > 0>", "title": "<real title from oEmbed>", "channel": "<from oEmbed>", "start": <seconds>, "category": "<one of the keys above>", "component": "<which part of OUR video it feeds, e.g. 'McGraw green-screen chair (shots 6-7)' or 'Flash mob finale (shots 25-28)'>", "copy": "<1-2 sentences: exactly what to copy and how>", "difficulty": "easy|medium|hard", "verified": true|false, "note": "<optional caveat>" }`
Keep text plain (no Markdown). Then reply with a short summary: how many items per category, any categories where you found little, and anything you couldn't verify.
