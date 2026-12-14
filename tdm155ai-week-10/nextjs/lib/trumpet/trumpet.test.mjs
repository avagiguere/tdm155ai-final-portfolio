// node --test lib/trumpet/trumpet.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { assignHands, blowing, fingeringChart, frequency, noteNames, partialFromY, readValves } from "./trumpet.js";

const open = [false, false, false];

test("open second partial is a written C4 (concert B♭3)", () => {
  const n = noteNames(frequency(0, open));
  assert.equal(n.written, "C4");
  assert.equal(n.concert, "B♭3");
});

test("real trumpet fingerings", () => {
  assert.equal(noteNames(frequency(0, [true, false, true])).written, "G3"); // 1+3 on the 2nd partial
  assert.equal(noteNames(frequency(1, [true, false, true])).written, "D4"); // 1+3 on the 3rd partial
  assert.equal(noteNames(frequency(1, open)).written, "G4");
  assert.equal(noteNames(frequency(2, [true, false, false])).written, "B♭4");
  assert.equal(noteNames(frequency(5, open)).written, "C6");
});

test("valves lower by 2, 1, 3 semitones", () => {
  const hz = frequency(2, open);
  assert.ok(Math.abs(frequency(2, [false, true, false]) - hz * 2 ** (-1 / 12)) < 1e-9);
  assert.ok(Math.abs(frequency(2, [true, false, false]) - hz * 2 ** (-2 / 12)) < 1e-9);
  assert.ok(Math.abs(frequency(2, [false, false, true]) - hz * 2 ** (-3 / 12)) < 1e-9);
});

test("hand height picks a partial: top is highest", () => {
  assert.equal(partialFromY(0.05), 5);
  assert.equal(partialFromY(0.95), 0);
  assert.ok(partialFromY(0.5, { smooth: true }) > 2 && partialFromY(0.5, { smooth: true }) < 3);
});

// A hand pointing up: wrist at the bottom, fingers above. `curl` lists fingers whose tips fold back to the palm.
function hand(curl = [], x = 0.7) {
  const p = Array.from({ length: 21 }, () => ({ x, y: 0.8 }));
  p[0] = { x, y: 0.9 };
  const fingers = { index: [5, 6, 7, 8], middle: [9, 10, 11, 12], ring: [13, 14, 15, 16], pinky: [17, 18, 19, 20] };
  for (const [name, [mcp, pip, dip, tip]] of Object.entries(fingers)) {
    p[mcp] = { x, y: 0.7 }; p[pip] = { x, y: 0.6 };
    if (curl.includes(name)) { p[dip] = { x, y: 0.68 }; p[tip] = { x, y: 0.75 }; }
    else { p[dip] = { x, y: 0.55 }; p[tip] = { x, y: 0.5 }; }
  }
  return p;
}

test("curled fingers press valves", () => {
  assert.deepEqual(readValves(hand()), [false, false, false]);
  assert.deepEqual(readValves(hand(["index", "ring"])), [true, false, true]);
});

test("a fist stops the sound", () => {
  assert.equal(blowing(hand()), true);
  assert.equal(blowing(hand(["index", "middle", "ring", "pinky"])), false);
});

test("the left hand on screen is the pitch hand, unless swapped", () => {
  const l = hand([], 0.2), r = hand([], 0.8);
  assert.equal(assignHands([r, l]).pitch, l);
  assert.equal(assignHands([r, l], { swap: true }).pitch, r);
  assert.equal(assignHands([r]).valve, r);
});

test("the chart covers the usual range, written F♯3 to C6", () => {
  const chart = fingeringChart();
  assert.equal(chart[0].written, "F♯3");
  assert.equal(chart.at(-1).written, "C6");
});
