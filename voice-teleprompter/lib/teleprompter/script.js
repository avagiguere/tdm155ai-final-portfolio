// The teleprompter's script format, and the sample script (THE TEXT TO CHANGE, or paste your own on the page).
//
//   # Section name          a heading for the operator and talent: shown, never spoken
//   [smile at camera 2]     directions in [brackets] or (parentheses): shown dimmed, never spoken
//   word[[confetti]]        an on-screen effect, fired when the reader says that word (effects: lib/teleprompter/effects.js)
//   word[[lower:Name|Job]]  some effects take text after a colon
//   a blank line            a new paragraph
// Everything else is read aloud, and the prompter follows it word by word (lib/teleprompter/match.js).

import { words } from "../voice/speech.js";

export const sample = `# Open
[Camera 1, wide. Wait for the music to fade.]
Good evening, [[title:Live at Six]] and welcome [[lower:Your Name|Host]] to the show. Tonight we're coming to you live from the studio, and we have a packed hour ahead.

# Headlines
[Camera 2, close-up.]
First, [[zoom]] the city council voted to keep the river park open late through the summer. Families and food trucks [[confetti]] are already planning for it.

Then, [[wide]] the high school robotics team built a robot that can sort recycling faster than any of them can. They head to the state finals [[stars]] next week.

# Weather
[Toss to the weather wall.]
Let's check the sky. Expect clear skies tonight, a cool breeze [[tint:cool]] off the water, and sunshine [[tint:warm]] all weekend long. [[sparkles]]

# Close
[Camera 1, wide.]
That's all for tonight. [[clear]] Thank you for watching, stay curious, and we'll see you tomorrow. [[hearts]]`;

const CUE = /^\[\[([^\]]+)\]\]$/;

// Script text → { blocks, list }.
//   blocks: [{ kind: "heading" | "direction", text } | { kind: "para", parts: [{ kind: "word", text, index, cues? } | { kind: "note", text }] }]
//   list:   the spoken words in order, [{ text, norm, index, block, cues? }], for the follower. `cues` are the effect
//           names written as [[...]] right after that word.
export function parsePrompt(source) {
  const blocks = [];
  const list = [];
  let para = null;
  let waiting = []; // cues written before any word: they go on the next word
  const addCue = (cue) => {
    const last = list[list.length - 1];
    if (!last) { waiting.push(cue); return; }
    last.cues = [...(last.cues || []), cue];
    last.part.cues = last.cues;
  };
  for (const raw of String(source || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { para = null; continue; }
    if (line.startsWith("#")) { blocks.push({ kind: "heading", text: line.replace(/^#+\s*/, "") }); para = null; continue; }
    if (/^(\[[^\]]*\]|\([^)]*\))$/.test(line)) { blocks.push({ kind: "direction", text: line }); para = null; continue; } // a direction on its own line
    // Split the line into cues ([[...]]), directions ([...] or (...)), and spoken text.
    for (const piece of line.split(/(\[\[[^\]]*\]\]|\[[^\]]*\]|\([^)]*\))/)) {
      if (!piece.trim()) continue;
      const cue = piece.match(CUE);
      if (cue) { addCue(cue[1].trim()); continue; }
      if (!para) { para = { kind: "para", parts: [] }; blocks.push(para); }
      if (/^[[(]/.test(piece)) { para.parts.push({ kind: "note", text: piece }); continue; }
      for (const token of piece.split(/\s+/).filter(Boolean)) {
        const [w] = words(token);
        if (!w) { // punctuation on its own ("—"): attach to the previous word
          const last = para.parts[para.parts.length - 1];
          if (last?.kind === "word") last.text += ` ${token}`; else para.parts.push({ kind: "note", text: token });
          continue;
        }
        const word = { kind: "word", text: token, index: list.length };
        const entry = { text: token, norm: w.replace(/'/g, ""), index: list.length, block: blocks.length - 1 };
        Object.defineProperty(entry, "part", { value: word, enumerable: false }); // so a later cue can mark the shown word
        if (waiting.length) { entry.cues = waiting; word.cues = waiting; waiting = []; }
        para.parts.push(word);
        list.push(entry);
      }
    }
  }
  return { blocks, list };
}
