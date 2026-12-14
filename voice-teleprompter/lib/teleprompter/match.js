// Matching real speech to the script, more forgivingly than plain spelling. Speech recognizers write what they hear,
// not what's in your script, so before comparing, both sides are put in the same "canonical" form:
//   - numbers become words, both ways ("5" ↔ "five", "2026" ↔ "twenty twenty six")
//   - sound-alikes become one word ("their"/"there"/"they're", "two"/"too"/"to", "council"/"counsel")
//   - spelling that sounds the same is evened out ("ph" = "f", "ck" = "k", doubled letters, a silent final e, plurals)
//   - a word heard as two ("a head" for "ahead") is joined, and two heard as one are split
// Then lib/voice/follow.js keeps the place, and `resync` finds the reader anywhere in the script (backward too)
// when the place has been lost for a while.

import { follow, similar } from "../voice/follow.js";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function under100(n) { return n < 20 ? [ONES[n]] : [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])]; }
function under1000(n) { return n < 100 ? under100(n) : [ONES[Math.floor(n / 100)], "hundred", ...(n % 100 ? under100(n % 100) : [])]; }

// "2026" → ["twenty", "twenty", "six"]; "5" → ["five"]; "1st" → ["first"]-ish (digits only, the rest dropped).
export function numberWords(token) {
  const n = Number(token);
  if (!/^\d+$/.test(token) || !Number.isFinite(n)) return [token];
  if (n < 1000) return under1000(n);
  if (n >= 2000 && n < 2010) return ["two", "thousand", ...(n % 10 ? [ONES[n % 10]] : [])];
  if (n >= 1100 && n < 2100) { const hi = Math.floor(n / 100), lo = n % 100; return [...under100(hi), ...(lo === 0 ? ["hundred"] : lo < 10 ? ["oh", ONES[lo]] : under100(lo))]; }
  if (n < 1e6) return [...under1000(Math.floor(n / 1000)), "thousand", ...(n % 1000 ? under1000(n % 1000) : [])];
  return token.split("").map((d) => ONES[Number(d)]);
}

const SAME = {}; // sound-alikes → one spelling
for (const group of [
  ["to", "two", "too"], ["for", "four", "fore"], ["there", "their", "theyre"], ["your", "youre", "yore"], ["its", "it's"],
  ["one", "won"], ["right", "write", "rite"], ["no", "know"], ["new", "knew"], ["see", "sea"], ["here", "hear"],
  ["weather", "whether"], ["where", "wear", "ware"], ["our", "hour"], ["hole", "whole"], ["by", "buy", "bye"],
  ["be", "bee"], ["so", "sew", "sow"], ["eye", "i"], ["were", "whir"], ["ok", "okay"], ["alright", "allright"],
  ["council", "counsel"], ["piece", "peace"], ["break", "brake"], ["week", "weak"], ["night", "knight"], ["sun", "son"],
]) for (const w of group) SAME[w.replace(/'/g, "")] = group[0];

// One word (lowercase, apostrophes already removed) → its canonical form.
export function canon(w) {
  let s = SAME[w] || w;
  if (s.length > 3) {
    s = s.replace(/ph/g, "f").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/qu/g, "kw")
      .replace(/x/g, "ks").replace(/^wh/, "w").replace(/(.)\1+/g, "$1");
    s = s.replace(/(?<=..)(es|s)$/, "").replace(/(?<=...)e$/, "");
  }
  return s;
}

// Expand a word into canonical pieces (a number can be several words).
const pieces = (w) => numberWords(w).map(canon);

// The script's spoken words (parsePrompt's list) → the list follow() runs on: [{ norm, ref }], where ref is the
// index of the script word it came from (a number like "2026" makes several entries with the same ref).
export function matchList(list) {
  const out = [];
  for (const w of list) for (const p of pieces(w.norm)) out.push({ norm: p, ref: w.index });
  const known = new Set(out.map((m) => m.norm));
  const joined = new Map(); // "foodtruck" → ["food", "truck"]: two script words heard as one
  for (let i = 0; i + 1 < out.length; i++) joined.set(out[i].norm + out[i + 1].norm, [out[i].norm, out[i + 1].norm]);
  return Object.assign(out, { known, joined });
}

// Heard words (from words(), lowercase) → canonical, with split words joined and joined words split.
export function prepareHeard(heard, ml) {
  const flat = heard.map((h) => h.replace(/'/g, "")).flatMap(pieces);
  const out = [];
  for (let i = 0; i < flat.length; i++) {
    const h = flat[i], next = flat[i + 1];
    if (!ml.known.has(h) && next !== undefined && ml.known.has(canon(h + next))) { out.push(canon(h + next)); i++; continue; }
    if (!ml.known.has(h) && ml.joined.has(h)) { out.push(...ml.joined.get(h)); continue; }
    out.push(h);
  }
  return out;
}

// Positions: script index (what the page shows) ↔ match-list index (what the follower uses).
export function toScript(ml, m, total) { return m >= ml.length ? total : ml[m].ref; }
export function toMatch(ml, index) { const i = ml.findIndex((e) => e.ref >= index); return i < 0 ? ml.length : i; }

// Follow forward from `from` (a match-list index), forgiving like a human listener.
export function followSpeech(ml, from, heardCanon) {
  return follow(ml, from, heardCanon, { window: 8, threshold: 0.7, lookahead: 120, minChars: 9 });
}

// Lost: find the last few heard words anywhere in the script (backward too), nearest to where we think we are.
// Returns the match-list index right after the run, or -1. Needs 4 words in a row (3 of them right, including the
// last) with real content, so a common phrase can't yank the place around.
export function resync(ml, from, heardCanon, { threshold = 0.7 } = {}) {
  const run = heardCanon.slice(-4);
  if (run.length < 4) return -1;
  let best = -1, bestDist = Infinity;
  for (let j = 0; j + 4 <= ml.length; j++) {
    let hits = 0, chars = 0, long = 0;
    for (let k = 0; k < 4; k++) {
      if (similar(run[k], ml[j + k].norm) >= threshold) { hits++; chars += ml[j + k].norm.length; if (ml[j + k].norm.length >= 4) long++; }
    }
    if (hits < 3 || similar(run[3], ml[j + 3].norm) < threshold || chars < 12 || long < 2) continue;
    const end = j + 4;
    const dist = end >= from ? end - from : (from - end) * 1.5; // prefer ahead a little
    if (dist < bestDist) { bestDist = dist; best = end; }
  }
  return best;
}
