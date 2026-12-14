// node --test lib/teleprompter/match.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { canon, followSpeech, matchList, numberWords, prepareHeard, resync, toMatch, toScript } from "./match.js";
import { parsePrompt, sample } from "./script.js";
import { words } from "../voice/speech.js";

const script = (text) => { const { list } = parsePrompt(text); return { list, ml: matchList(list) }; };
const heard = (ml, text) => prepareHeard(words(text), ml);

test("numbers become words", () => {
  assert.deepEqual(numberWords("5"), ["five"]);
  assert.deepEqual(numberWords("42"), ["forty", "two"]);
  assert.deepEqual(numberWords("2026"), ["twenty", "twenty", "six"]);
  assert.deepEqual(numberWords("2005"), ["two", "thousand", "five"]);
});

test("sound-alikes and spellings meet", () => {
  assert.equal(canon("counsel"), canon("council"));
  assert.equal(canon("their"), canon("there"));
  assert.equal(canon("two"), canon("to"));
  assert.equal(canon("trucks"), canon("truck"));
  assert.equal(canon("phone"), canon("fone"));
});

test("a number in the script matches digits or words in speech", () => {
  const { list, ml } = script("We sold 25 tickets in 2026 alone.");
  const end = followSpeech(ml, 0, heard(ml, "we sold twenty five tickets in twenty twenty six alone")).pos;
  assert.equal(toScript(ml, end, list.length), list.length);
  const end2 = followSpeech(ml, 0, heard(ml, "we sold 25 tickets in 2026 alone")).pos;
  assert.equal(toScript(ml, end2, list.length), list.length);
});

test("split and joined words", () => {
  const { ml } = script("We have a packed hour ahead, then the food trucks.");
  const h = heard(ml, "we have a packed our a head then the foodtrucks");
  const pos = followSpeech(ml, 0, h).pos;
  assert.equal(pos, ml.length);
});

test("resync finds the reader behind a wrong jump, and far ahead", () => {
  const { list, ml } = script(sample);
  const at = (w) => toMatch(ml, list.findIndex((x) => x.norm === w));
  // The place jumped wrongly to the weather; the reader is actually still in the headlines.
  const back = resync(ml, at("expect"), heard(ml, "the river park open"));
  assert.equal(ml[back - 1].norm, canon("open"));
  assert.ok(back < at("expect"));
  // The reader skipped ahead to the close.
  const ahead = resync(ml, at("first"), heard(ml, "thank you for watching"));
  assert.equal(ml[ahead - 1].norm, canon("watching"));
});

test("resync ignores a common phrase", () => {
  const { ml } = script(sample);
  assert.equal(resync(ml, 0, heard(ml, "and the and the")), -1);
});

test("the sample reads through with typical recognizer mistakes", () => {
  const { list, ml } = script(sample);
  const said = "good evening and welcome to the show tonight were coming to you live from the studio and we have a packed our a head first the city counsel voted to keep the river park open late through the summer families and foodtrucks are already planning for it";
  let committed = 0;
  const h = heard(ml, said);
  for (let n = 1; n <= h.length; n++) committed = Math.max(committed, followSpeech(ml, 0, h.slice(0, n)).pos);
  assert.equal(list[toScript(ml, committed, list.length) - 1].norm, "it");
});
