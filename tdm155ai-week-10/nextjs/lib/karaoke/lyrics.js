// Lyrics for /karaoke: turning a song into timed lines (start and end in seconds, words for display and matching),
// fetching synced lyrics for library songs from LRCLIB (https://lrclib.net, free, no key, open to browsers), and
// adding dance moves and shout-outs to songs that don't have their own.

import { words } from "../voice/speech.js";

const plainWord = (token) => (words(token)[0] || "").replace(/'/g, "");

// [{ text, start, end, ...extras }] → the same, numbered, with `tokens` (display) and `plain` (matching).
export function prepare(lines) {
  return lines.map((line, i) => {
    const tokens = line.text.split(/\s+/).filter(Boolean);
    return { ...line, i, tokens, plain: tokens.map(plainWord) };
  });
}

// The built-in song (lib/karaoke/song.js) counts in beats; turn its lines into seconds.
export function fromBeats(song) {
  const spb = 60 / song.bpm;
  let beat = song.countIn ?? 8;
  return prepare(song.lines.map((line) => {
    const beats = line.beats ?? song.beatsPerLine ?? 8;
    const out = { ...line, start: beat * spb, end: (beat + beats) * spb };
    beat += beats;
    return out;
  }));
}

// LRC text ("[01:02.35] words") → [{ t, text }] in time order. A line can carry several time tags.
export function parseLRC(lrc) {
  const out = [];
  for (const raw of String(lrc || "").split(/\r?\n/)) {
    const tags = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!tags.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    for (const m of tags) out.push({ t: Number(m[1]) * 60 + Number(m[2]), text });
  }
  return out.sort((a, b) => a.t - b.t);
}

// Timed LRC lines → karaoke lines. Each sung line lasts until the next one starts (at most `longest` seconds, so an
// instrumental break shows as a gap). Empty LRC lines only mark where the previous line ends.
export function fromLRC(entries, { longest = 8 } = {}) {
  const lines = [];
  entries.forEach((e, k) => {
    if (!e.text) return;
    const next = entries[k + 1]?.t ?? e.t + longest;
    lines.push({ text: e.text, start: e.t, end: Math.min(next, e.t + longest) });
  });
  return prepare(lines);
}

// Ask LRCLIB for the song's synced lyrics; of the matches, take the one closest in length to the video.
export async function findLyrics({ title, artist, duration }) {
  const ask = async (params) => {
    const res = await fetch(`https://lrclib.net/api/search?${new URLSearchParams(params)}`);
    if (!res.ok) throw new Error(`The lyrics service answered ${res.status}.`);
    return (await res.json()).filter((x) => x.syncedLyrics);
  };
  let found = await ask({ track_name: title, artist_name: artist });
  if (!found.length) found = await ask({ q: `${title} ${artist}` });
  if (!found.length) throw new Error(`No time-stamped lyrics found for “${title}” by ${artist}. Check the spelling of the title and artist.`);
  if (duration) found.sort((a, b) => Math.abs(a.duration - duration) - Math.abs(b.duration - duration));
  const best = found[0];
  return { source: `${best.artistName} – ${best.trackName}`, duration: best.duration, entries: parseLRC(best.syncedLyrics) };
}

// Dance moves and shout-outs for a song that has none: a move on every fourth line (taking turns through the moves),
// and on every sixth line without a move, shout its last word. `moves` (line number from 1 → move name) overrides.
export function autoPrompts(lines, moveNames, { moves = null } = {}) {
  let turn = 0;
  return lines.map((line, k) => {
    if (moves) return moves[k + 1] ? { ...line, move: moves[k + 1] } : line;
    if (k % 4 === 2) return { ...line, move: moveNames[turn++ % moveNames.length] };
    const last = [...line.plain].reverse().find((w) => w.length >= 3);
    if (k % 6 === 5 && last) return { ...line, say: last };
    return line;
  });
}
