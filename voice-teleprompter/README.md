# Voice Teleprompter

A teleprompter that **follows your voice**. Read your script aloud and it scrolls with you, holds still while you ad-lib, and finds your place again if you skip ahead or go back. Turn on the camera to see yourself **next to the words** (or with the words scrolling over the video), and mark words in the script to fire **on-screen effects** — confetti, a name strip, a title card, zoom, color looks, rain — as you say them. Hand gestures fire effects too, and the program picture can be recorded.

Made for TDM 155AI (live media production), week 10.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, and **Chrome** (or Edge) for the microphone, camera, and speech recognition.

```
npm install
npm run dev
```

Open **http://localhost:3000** in Chrome and allow the microphone (and camera, if you turn it on). The first load takes a few seconds while it builds.

No API key is needed: Chrome's built-in speech recognition is free. For the optional, more accurate **OpenAI** recognizer, copy `.env.example` to `.env.local` and add an `OPENAI_API_KEY` (this uses API credits).

## How to use it

1. **Start listening** and read the sample script (or paste your own: *Paste or edit the script*). Pick your accent from the menu next to it.
2. The **Heard** line shows what the recognizer caught: green words matched the script, grey ones didn't. Lots of grey means it's mishearing you — choose your accent, move closer to the mic, or try OpenAI.
3. **No mic?** *Demo reader* reads the script aloud for you, with mistakes and ad-libs, so you can see it follow along.
4. **📹 Turn on the camera + effects**, then choose a layout:
   - **Side by side** — words on the left, camera on the right
   - **Stacked** — words above the camera
   - **Words over the video** — the script scrolls along the bottom of your picture (on screen only, never recorded)
5. **Open talent window** puts the words full screen on another monitor for the presenter (press **F** there). It has *Mirror* and *Flip* settings for a glass teleprompter rig.
6. **● Record** saves the camera, the effects, and the mic to a video file. For a livestream, capture the full-screen program picture in OBS.

Click any word to jump there. Keys: **↓/↑** move 5 words, **Page Down/Page Up** move a paragraph.

## Writing a script

```
# Weather                      ← a section heading (shown, never spoken)
[Toss to the weather wall.]    ← a direction in [brackets] or (parentheses): shown, never spoken
Expect clear skies tonight and sunshine [[tint:warm]] all weekend.
```

Write an effect in `[[double brackets]]` right after a word; it fires when you say that word.

| Effect | What it does |
| --- | --- |
| `confetti`, `hearts`, `sparkles`, `stars`, `thumbs` | a burst on screen |
| `lower:Dana Lee\|Host` | a name strip at the bottom |
| `title:Live at Six` | big centered words |
| `zoom`, `wide` | punch in on the speaker / back out |
| `shake`, `flash` | a quick camera shake / white flash |
| `tint:warm` (or `cool`, `mono`, `vintage`, `none`) | a color look |
| `rain`, `snow` | weather until `clear` |
| `clear` | removes color, zoom, weather, and strips |

**Gestures** (hold still for a moment): 👍 thumbs up → thumbs, ✌️ peace → confetti, 🤟 I-love-you → hearts, ☝️ pointing up → sparkles, 👎 thumbs down → rain.

## How it works

- **Following the voice** (`lib/teleprompter/match.js`, `lib/voice/follow.js`): each phrase the recognizer sends is matched word by word to the next few words of the script, fuzzily, so misheard words don't lose the place. Both sides are first put in a "canonical" form — numbers as words (`5` = `five`), sound-alikes merged (`their`/`there`, `council`/`counsel`), spelling evened out, split or joined words fixed (`a head` = `ahead`). If several heard words in a row don't fit, it searches the whole script (backward too) for the last four words to find the reader again.
- **Scrolling** (`lib/teleprompter/Prompter.jsx`): the next word glides onto the red reading line; *Scroll ahead* leads by a few words to make up for recognition lag.
- **Talent window**: kept in step with the operator page over a `BroadcastChannel` (same browser, same computer).
- **Camera and effects** (`lib/teleprompter/Program.jsx`, `effects.js`): the camera and effects are drawn on one canvas, so recording (`MediaRecorder`) captures both. Gestures use Google's MediaPipe gesture recognizer, loaded from its CDN (needs internet the first time).
- **Speech**: Chrome's Web Speech API (free; Chrome sends audio to Google's recognizer), or OpenAI realtime transcription via a short-lived token minted by `app/voice/token/route.js`, so the real key never reaches the browser.

## Files to change

- `lib/teleprompter/script.js` — the sample script and the script format
- `lib/teleprompter/effects.js` — what each effect looks like, and which gesture fires which
- `lib/teleprompter/Teleprompter.jsx` — the operator page

## Tests

```
npm test
```
