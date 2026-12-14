// node --test lib/teleprompter/script.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { parsePrompt, sample } from "./script.js";
import { follow } from "../voice/follow.js";
import { words } from "../voice/speech.js";

test("headings and directions are shown but not spoken", () => {
  const { blocks, list } = parsePrompt("# Open\n[Wide shot]\n[Camera 1] Hello (smile) there, friends.\n\nBye now.");
  assert.deepEqual(blocks.map((b) => b.kind), ["heading", "direction", "para", "para"]);
  assert.deepEqual(list.map((w) => w.norm), ["hello", "there", "friends", "bye", "now"]);
  assert.deepEqual(blocks[2].parts.map((p) => p.kind), ["note", "word", "note", "word", "word"]);
});

test("[[cues]] attach to the word before them, and aren't spoken", () => {
  const { blocks, list } = parsePrompt("[[title:Hi]] Hello there [[confetti]] friends.\nNext line. [[lower:Dana Lee|Host]]");
  assert.deepEqual(list.map((w) => w.norm), ["hello", "there", "friends", "next", "line"]);
  assert.deepEqual(list[0].cues, ["title:Hi"]);
  assert.deepEqual(list[1].cues, ["confetti"]);
  assert.deepEqual(list[4].cues, ["lower:Dana Lee|Host"]);
  assert.deepEqual(blocks[0].parts[1].cues, ["confetti"]);
  assert.equal(blocks[0].parts.filter((p) => p.kind === "note").length, 0);
});

test("the follower keeps its place in the sample, across a direction", () => {
  const { list } = parsePrompt(sample);
  const { pos } = follow(list, 0, words("good evening and welcome to the show tonight were coming to you live"));
  assert.equal(list[pos - 1].norm, "live");
  const first = list.findIndex((w) => w.norm === "first");
  const { pos: p2 } = follow(list, first, words("first the city council voted to keep the river park open"));
  assert.equal(list[p2 - 1].norm, "open");
});
