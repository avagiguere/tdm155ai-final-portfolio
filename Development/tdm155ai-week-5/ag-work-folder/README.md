---
title: Agent work folder
description: The prompts given to research subagents for the Ava + Felicity music video, and what each one reported back.
author: claude
---

# Agent work folder

On 2026-10-07 Claude ran five research subagents in parallel to help prepare the combined music video (Tim McGraw, "Live Like You Were Dying" + Oasis, "She's Electric"). Each folder holds the exact prompt given and the agent's final report (`output.md`). The documents they wrote are in `docs/how-to/`, `docs/ai-research/`, and `docs/readings/`.

Every prompt starts by pointing the agent to [`_shared-context.md`](_shared-context.md): the project summary, rules, and reply format.

| # | Agent | Wrote |
| --- | --- | --- |
| 01 | Source video analysis | `docs/ai-research/source-videos-breakdown.md`, `docs/readings/*` |
| 02 | Combining the two songs (audio) | `docs/how-to/combining-two-songs.md`, `docs/how-to/building-a-playback-track.md` |
| 03 | Green screen, PiP grid, electric effects, grade | `docs/how-to/green-screen-floating-chair.md`, `picture-in-picture-grid.md`, `electric-effects.md`, `muted-to-color-grade.md` |
| 04 | Location, lip-sync, flash mob | `docs/how-to/lip-sync-to-playback.md`, `shooting-on-location-around-harvard.md`, `planning-a-flash-mob.md` |
| 05 | Story, treatment, shot list | `docs/ai-research/two-song-music-videos-and-story.md`, `docs/how-to/treatment-and-shot-list.md` |
| 06 | Inspiration clips, verified (2026-10-12) | `06-inspiration-clips/clips.json` (47 YouTube links checked with oEmbed), used by the production board in `tracker/` |

## Failed attempts

Agents 02 and 05 were stopped by the API's content filter ("Output blocked by content filtering policy") on their first runs, and 05 on its second run too. The likely cause is song lyrics: the first prompts and shared context quoted short lyric fragments. These were rewritten to name moments by section labels (M-CH1, O-PRE1, …) and relaunched. Each prompt is kept as `prompt-attempt-N.md`, with a note on each failure. The highest-numbered one is the run that produced `output.md`. `_shared-context.md` is the revised version. The first version had the lyric fragments, and agents 01, 03, and 04 were started with it.
