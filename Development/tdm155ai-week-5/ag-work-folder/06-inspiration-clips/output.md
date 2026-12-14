# Agent 06 report: Inspiration clips

I wrote the list to `ag-work-folder/06-inspiration-clips/clips.json`. It has 47 YouTube items in the requested schema, and every ID passed the oEmbed check. None was dropped and there are no non-YouTube links. The total is 2 over the 35–45 target. I kept the extras so the levitation and walk-and-attitude categories each have more than one item.

**How I verified:** I hit the same oEmbed endpoint the brief names, but through curl from a Python build script instead of WebFetch. That was faster across about 100 candidates. The script wrote the title and channel straight from the oEmbed response into each item, so nothing was typed by hand.

**Items per category:**

| Category | Items |
|---|---|
| original-mcgraw | 8 |
| original-oasis | 6 |
| walk-and-attitude | 3 |
| flash-mob | 3 |
| levitation | 2 |
| green-screen | 3 |
| pip-grid | 3 |
| electric-fx | 3 |
| color-transition | 3 |
| match-cut | 2 |
| collage-animation | 2 |
| lip-sync | 2 |
| music-edit | 3 |
| story | 4 |

- **Original-video moments:** timestamps come from `docs/ai-research/source-videos-breakdown.md`, so treat them as about ±2 s for McGraw and ±3 s for Oasis. They are described only by section labels and visuals. No lyrics are quoted or paraphrased anywhere in the file.
- **Other start times:** only two clips start somewhere other than 0, and both come from chapter lists in the video descriptions. The Kevin Stratvert Resolve green-screen tutorial starts at 20 s (`7o0E49BztuA`) and the Nomad R lightning tutorial at 10 s (`dwFqAdEbTHQ`). Everything else is 0 with "Watch whole" in the note.

**Where I found little:**
- **Levitation:** good beginner tutorials for the specific "sit on an invisible chair" trick are thin. Most results are Shorts or After Effects tutorials. I kept the Motion Array green-screen levitation tutorial and Thomas Gelder's floating tutorial. I didn't confirm from Gelder's description that it uses a clean plate, and the note says so.
- **Flash mob:** there's no official upload of the T-Mobile Liverpool Street dance, so I dropped it. I kept the Antwerp "Sound of Music" mob and two Improv Everywhere videos (Food Court Musical and Frozen Grand Central).
- **Lip-sync:** there are few solid "how to perform lip-sync" videos. Most are slow-motion playback tricks.

**Content I couldn't confirm:**
- **Wizard of Oz clip:** I used Warner Bros.' official "Munchkinland" clip. It may start after the actual sepia-to-color door moment, and the note says so.
- **Oasis verse 2 gags:** the exact times of the TV wall and other gags couldn't be verified, so I cut that item.
- **Story references:** I didn't include Tropico. It's 27 minutes and marked explicit, though it is on Lana Del Rey's official channel (`VwuHOQLSpEg`).

The build script is in my scratchpad (`build.py`) if the list needs regenerating.
