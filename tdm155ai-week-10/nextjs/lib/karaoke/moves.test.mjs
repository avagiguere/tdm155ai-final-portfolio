// node --test lib/karaoke/moves.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { detectMoves } from "./moves.js";

// A person standing still, facing an unmirrored camera: their left side is on the right of the picture.
function standing(changes = {}) {
  const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }));
  Object.assign(p[0], { x: 0.5, y: 0.25 });
  Object.assign(p[11], { x: 0.6, y: 0.4 }); Object.assign(p[12], { x: 0.4, y: 0.4 });
  Object.assign(p[13], { x: 0.62, y: 0.52 }); Object.assign(p[14], { x: 0.38, y: 0.52 });
  Object.assign(p[15], { x: 0.63, y: 0.64 }); Object.assign(p[16], { x: 0.37, y: 0.64 });
  Object.assign(p[23], { x: 0.57, y: 0.7 }); Object.assign(p[24], { x: 0.43, y: 0.7 });
  for (const [i, v] of Object.entries(changes)) Object.assign(p[i], v);
  return p;
}
const mirror = (p) => p.map((q) => ({ ...q, x: 1 - q.x }));

test("standing still is no move", () => assert.deepEqual(detectMoves(standing()), []));
test("no body, no moves", () => { assert.deepEqual(detectMoves([]), []); assert.deepEqual(detectMoves(undefined), []); });

test("arms up", () => assert.ok(detectMoves(standing({ 15: { y: 0.1 }, 16: { y: 0.1 } })).includes("armsUp")));

test("left hand up is the dancer's left, mirrored or not", () => {
  const p = standing({ 15: { x: 0.65, y: 0.1 } });
  assert.deepEqual(detectMoves(p), ["leftUp"]);
  assert.deepEqual(detectMoves(mirror(p)), ["leftUp"]);
});

test("right hand up", () => assert.deepEqual(detectMoves(standing({ 16: { x: 0.35, y: 0.1 } })), ["rightUp"]));

test("arms out", () => {
  const p = standing({ 15: { x: 0.85, y: 0.42 }, 16: { x: 0.15, y: 0.42 } });
  assert.deepEqual(detectMoves(p), ["armsOut"]);
  assert.deepEqual(detectMoves(mirror(p)), ["armsOut"]);
});

test("clap", () => assert.deepEqual(detectMoves(standing({ 15: { x: 0.51, y: 0.5 }, 16: { x: 0.49, y: 0.5 } })), ["clap"]));

test("hands on head", () => assert.ok(detectMoves(standing({ 15: { x: 0.58, y: 0.2 }, 16: { x: 0.42, y: 0.2 } })).includes("handsOnHead")));

test("lean left and right, mirrored or not", () => {
  const left = standing({ 0: { x: 0.6 }, 11: { x: 0.7 }, 12: { x: 0.5 } });
  assert.deepEqual(detectMoves(left), ["leanLeft"]);
  assert.deepEqual(detectMoves(mirror(left)), ["leanLeft"]);
  const right = standing({ 0: { x: 0.4 }, 11: { x: 0.5 }, 12: { x: 0.3 } });
  assert.deepEqual(detectMoves(right), ["leanRight"]);
});

test("unseen hands don't count", () => assert.deepEqual(detectMoves(standing({ 15: { y: 0.1, visibility: 0.1 }, 16: { y: 0.1, visibility: 0.1 } })), []));
