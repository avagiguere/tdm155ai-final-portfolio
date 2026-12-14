# TDM 155AI: everything I made (Fall 2026)

Ava Giguere · *Making Stuff in the Age of AI* · built from this folder on Dec 13, 2026.

**Final is due Monday, Dec 14, by 5:00 p.m.** (final project + portfolio + oral reflection + external drive).
The requirements come from the week 11 brief: `tdm155ai-week-11/nextjs/content/final-project-and-portfolio/README.md`.

---

## 1. Timeline, week by week

Classes met on Wednesdays. The dates come from the git history and from when the files were saved.

| Week | Class date | Theme | What I made | Where it lives |
|---|---|---|---|---|
| 1 | Sep 9 | AI images | **Week 1 image experiment**: 6 prompts × 12 models = 72 images, in a gallery | `week-1-image-experiment/` · **online: https://tdm155ai.github.io/week-1-image-experiment/** |
| 2 | Sep 16 | Setup, APIs | Setup (Git, gh, ffmpeg, VS Code). **"Media artist" gallery**: one prompt across 20 image models | `tdm155ai-week-2/`, `media-artist-gallery/index.html` |
| 2 (assignment) | Sep 22 | Seeing my own photos | **12 of my photos described by Claude vs ChatGPT** (description, caption, alt text), side by side | `images for week 2 assignment/week2-image-descriptions.html`, `week2-version-comparison.html` |
| 3 | Sep 23 (done Sep 30) | Cameras, light, sound | **Gimbal vs Handheld on Ice**: shake measured with ffmpeg on rink, lake and ski footage | `gimbal_vs_handheld/` (FINDINGS.md, clips) · `Gimbal vs Handheld on Ice/index.html` · artifact: https://claude.ai/artifact/23u5b5W96EQbRBMztuWoZX |
| 4 | Sep 30 | Forms of content | Class "list of lists" (memes, platforms, media) | `tdm155ai-week-4/` |
| 5 | Oct 7 | Notebooks and research | **My commits to the week 5 repo**: `/outline` (brain dump → concept map), `/studio` (music video planner), music video research; scrapbook album pages | `Development/tdm155ai-week-5/` · site: https://tdm155ai-week-5.vercel.app |
| — | Oct 5 | (side project) | **Overlap**: shared friends' calendar (Google Apps Script) | `overlap-calendar/` |
| 6 | Oct 14 | Studies and skills | **My commit: md-to-pdf skill** (Markdown → printable PDF) | `tdm155ai-week-6/` |
| 7–8 | Oct 21, Oct 28 | Unit 2: first project | Music video shoot, edits, production board | see First Project below |
| **Unit 2 due** | **Nov 6** | **First Project** | **Live Like You Were Electric** (with Felicity): music video, v1 Nov 3 → v5 Nov 5; edit written as code (Node + ffmpeg) | `videos/…edit v5.mp4`, `music-video-edit/`, **private repo: github.com/avagiguere/live-like-you-were-electric** · production binder: https://claude.ai/artifact/WdUHDs7abJCtr9UWheLQHU |
| 9 | Nov 4 | Agents, systems | Class agent systems + podcast-prep app; bot ensemble | `tdm155ai-week-9/`, `tdm155ai-bot-ensemble/` |
| 10 | Nov 11 | Installations | **Karaoke** and **Air trumpet** (pages in the week 10 app), and **Voice Teleprompter** (Nov 18) | `tdm155ai-week-10/nextjs/app/karaoke`, `…/trumpet`, `voice-teleprompter/` |
| 11 | Nov 18 | Games | **Tag Trail** (the purple NFC app): two-team riddle hunt with NFC stickers, host page, live scoreboard | `tdm155ai-week-11/nfc-app/app/purple/` |
| 12 | Nov 25 | No class (Thanksgiving) | — | — |
| 13 | Dec 2 | Portfolios | Beat Stage in progress | — |
| **Final** | Nov 30 → **Dec 9 rough draft** | **Final project** | **Beat Stage**: audio-reactive stage, beat-snapped clip triggers, camera with face-tracked accessory, karaoke, one-take recording; 5 genre packs | `beat-stage/index.html` · artifact: https://claude.ai/artifact/3guKHvJzvr6NomkpC1NicX |
| **Portfolio** | **Dec 9** | **Portfolio** | **My Life, Mapped**: interactive map of the semester, each project placed where it happened, with 5 mini-games | `semester-map/index.html` · repo: github.com/avagiguere/my-life-mapped |

### My sites, all together

| Site | Kind | Link / how to open it |
|---|---|---|
| Week 1 image experiment | GitHub Pages (public) | https://tdm155ai.github.io/week-1-image-experiment/ |
| Week 5 Notebook (class + my pages) | Vercel | https://tdm155ai-week-5.vercel.app |
| Gimbal vs Handheld on Ice | Claude artifact (shared with org) | https://claude.ai/artifact/23u5b5W96EQbRBMztuWoZX |
| Live Like You Were Electric, production binder | Claude artifact (shared with org) | https://claude.ai/artifact/WdUHDs7abJCtr9UWheLQHU |
| Beat Stage (final project) | Claude artifact (**private**) | https://claude.ai/artifact/3guKHvJzvr6NomkpC1NicX |
| My Life, Mapped (portfolio) | Local page + GitHub repo | `semester-map/index.html` |
| Media artist gallery | Local page | `media-artist-gallery/index.html` |
| Week 2 photo descriptions | Local pages | `images for week 2 assignment/*.html` |
| Overlap calendar | Apps Script (demo locally) | `overlap-calendar/Index.html` |
| Voice Teleprompter | Next.js app (`npm run dev`) | `voice-teleprompter/` |
| Karaoke, Air trumpet | Pages in the week 10 app (`localhost:3000/karaoke`, `/trumpet`) | `tdm155ai-week-10/nextjs/` |
| Tag Trail | Page in the week 11 NFC app (`/purple`) | `tdm155ai-week-11/nfc-app/` |

*Not TDM (other classes, same folder):* Induced Quake Agent/Explorer (EPS 55; the map mentions it as "week 9's agents idea, used for science"), the hippo tusk paper and SuidDiet model (HEB 121), EPS 187 isotopes readings, and Happiness exam reviews.

---

## 2. Checklist against the final brief

| Requirement | Status | Notes |
|---|---|---|
| Final project, "a level or two up" from the first | ✅ | Beat Stage |
| Rough draft by Wed Dec 9 | ✅ | Beat Stage and the map were both updated Dec 9 |
| First project (Unit 2), with context repo | ✅ | Music video + `live-like-you-were-electric` repo (Nov 6), collaborator Felicity credited |
| Every practice/week in the portfolio | ✅ mostly | The map covers weeks 1–6 and 9–11. Tag Trail (week 11) is only mentioned briefly. |
| Portfolio that **analyzes and reflects**, not just lists | ⚠️ **TO DO** | In `semester-map/index.html`, all ~23 `REFLECTIONS` entries are empty and `DRAFT = true`. Write them (what you're proud of, threads, what changed Sep → Dec), then set `DRAFT = false`. |
| Reflection on AI + media / knowledge work / learning | ⚠️ **TO DO** | Not written anywhere yet. It could go in the welcome card or the README. |
| **Final oral reflection** (recorded walkthrough) | ❌ **TO DO** | No recording found in the folder |
| **Weekly videos** (at least as links) | ❌ **TO DO** | None found in the folder. Collect the Slack links. |
| Podcast (Unit 2, week after Nov 6) | ❓ | No recording found. Link it if it exists. |
| GitHub repo **or folder** with ALL work, shared with instructors | ⚠️ | `my-life-mapped` only holds the map; its `../` links break outside this folder. Share this whole folder (or the drive) as the submission, or copy the work in. |
| Uncommitted code saved somewhere | ⚠️ | Karaoke/teleprompter/trumpet (week 10) and Tag Trail (week 11) exist **only locally** and aren't committed. `beat-stage/` isn't in git. Make sure they're on the drive. |
| Stable video links | ⚠️ **TO DO** | |
| Unique identifiers in file names | ⚠️ check | |
| Collaborators named for each project | ✅/check | Felicity on the music video. Add any others (Tag Trail teammates?). |
| External drive handed in by **5:00 p.m. Mon Dec 14** | ❌ **TO DO** | |
