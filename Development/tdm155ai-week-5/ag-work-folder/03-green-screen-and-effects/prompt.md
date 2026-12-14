First read `C:\Users\avagi\OneDrive\tdm155ai - ava giguere\Development\tdm155ai-week-5\ag-work-folder\_shared-context.md` (project context, rules, and the reply format) and follow it. Then do this task.

# Agent 03: Green screen, frames-within-frame, and electric effects

Task: Write practical how-tos for the post-production-heavy parts.

1. Green screen in the Learning Lab: lighting the screen evenly vs. lighting the subject, distance from screen, avoiding spill, wardrobe (no green; careful with cowboy hats' shadows), the "chair wrapped in green paper so you look like you float" trick (paper wrinkles, shadows, matte cleanup, a garbage matte), camera settings (shutter, avoid motion blur, highest bitrate), and keying in free/cheap tools (DaVinci Resolve Delta Keyer/3D Keyer, CapCut chroma key, Premiere Ultra Key if they have it). How to make the background for the McGraw recreation.
2. The "squares around the performer" layout: building a picture-in-picture grid of clips (masks, nested timelines/compound clips, consistent borders, subtle motion), and how to plan shots so they fit those boxes (framing, aspect).
3. Electric effects: (a) in-camera with color-changing/RGB lights, flicker, practical light sources; (b) in post: glow, lightning bolts, crackle overlays, RGB split/glitch, light leaks, timed to the lyric "electric" (using markers on the beat). Free asset sources with licenses noted. (c) Optional AI: generating lightning/texture overlays or stylized stills with fal/OpenRouter scripts in `utils/` (read `utils/README.md`, do not run anything that needs keys), and an AI "photo album" sequence of generated images of them through life (consistency tips, ethics of making images of real people, label as AI).
4. The muted-to-color grade change: how to grade the opening dim/desaturated, then burst into saturated color at the switch, and how to fake an "old camera" look (vignette, grain, gate weave, flipped image) if the old Learning Lab camera can't be used.

Write: `docs/how-to/green-screen-floating-chair.md`, `docs/how-to/picture-in-picture-grid.md`, `docs/how-to/electric-effects.md`, `docs/how-to/muted-to-color-grade.md`. Include a short practice study (for week 6) in each.
