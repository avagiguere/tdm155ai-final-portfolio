// THE FILE TO CHANGE for /trumpet: how a B♭ trumpet makes its notes, and how two hands play it.
//
// A real trumpet works in two parts, and so does this one:
//   - The lips pick a "partial", one of the natural notes of the tube (the harmonic series). Here: the PITCH hand's
//     height. Higher hand, higher partial. An open hand blows; a fist stops the sound.
//   - The three valves add tubing and lower that note: valve 2 by 1 semitone, valve 1 by 2, valve 3 by 3. Here: the
//     VALVE hand's index, middle, and ring fingers. Curl a finger down to press its valve.
// So "C" (written) is open, with the hand at the second partial; "D" is valves 1+3 one partial up, and so on.

export const FUNDAMENTAL = 116.54; // B♭2, in Hz: the trumpet's tube; its partials are whole-number multiples
export const PARTIALS = [2, 3, 4, 5, 6, 8]; // the ones trumpeters use (the 7th is out of tune), low to high
export const VALVE_SEMITONES = [2, 1, 3]; // valve 1, valve 2, valve 3
export const FINGERS = [ // the valve hand's fingers that press valves 1, 2, 3: [tip, middle joint] landmark numbers
  { name: "index", tip: 8, pip: 6 },
  { name: "middle", tip: 12, pip: 10 },
  { name: "ring", tip: 16, pip: 14 },
];
export const PITCH_TOP = 0.12; // the pitch hand's range in the picture (0 = top, 1 = bottom)
export const PITCH_BOTTOM = 0.88;

const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

export function midiToName(midi) {
  const m = Math.round(midi);
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}
export const hzToMidi = (hz) => 69 + 12 * Math.log2(hz / 440);

// How many semitones the pressed valves lower the note. valves = [v1, v2, v3] booleans.
export function valveDrop(valves) {
  return valves.reduce((sum, down, i) => sum + (down ? VALVE_SEMITONES[i] : 0), 0);
}

// The sounding frequency for a partial (an index into PARTIALS, may be fractional when sliding) and the valves.
export function frequency(partialIndex, valves) {
  const i = Math.max(0, Math.min(PARTIALS.length - 1, partialIndex));
  const lo = Math.floor(i), hi = Math.min(PARTIALS.length - 1, lo + 1), f = i - lo;
  const open = FUNDAMENTAL * PARTIALS[lo] ** (1 - f) * PARTIALS[hi] ** f; // slide smoothly between partials (log scale)
  return open * 2 ** (-valveDrop(valves) / 12);
}

// The note's names: concert pitch (what sounds) and written pitch (what a trumpet player reads, a step higher).
export function noteNames(hz) {
  const midi = hzToMidi(hz);
  return { concert: midiToName(midi), written: midiToName(midi + 2), cents: Math.round((midi - Math.round(midi)) * 100) };
}

// The pitch hand's height (y of the middle of the hand, 0 = top) → a partial index, 0 = lowest. `smooth` slides
// between partials instead of snapping to the nearest one.
export function partialFromY(y, { smooth = false } = {}) {
  const n = PARTIALS.length;
  const t = Math.max(0, Math.min(1, (PITCH_BOTTOM - y) / (PITCH_BOTTOM - PITCH_TOP))); // 0 = bottom, 1 = top
  const raw = t * (n - 1);
  return smooth ? raw : Math.round(raw);
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Is a finger curled? Its tip is closer to the wrist than its middle joint is.
export function curled(hand, { tip, pip }) {
  return dist(hand[tip], hand[0]) < dist(hand[pip], hand[0]) * 1.05;
}

// The valve hand → [v1, v2, v3] (true = pressed).
export function readValves(hand) {
  return FINGERS.map((f) => curled(hand, f));
}

// The pitch hand blows unless it's a fist (three or more of the four fingers curled).
export function blowing(hand) {
  const four = [...FINGERS, { tip: 20, pip: 18 }];
  return four.filter((f) => curled(hand, f)).length < 3;
}

// Where the middle of a hand is (the base of the middle finger).
export const palm = (hand) => hand[9];

// Two hands (already mirrored to match the screen) → which is which. The pitch hand is the one on the left of the
// screen unless `swap`. One hand alone: decided by which half of the screen it's in.
export function assignHands(hands, { swap = false } = {}) {
  const sorted = [...hands].sort((a, b) => palm(a).x - palm(b).x);
  let pitch = null, valve = null;
  if (sorted.length >= 2) [pitch, valve] = [sorted[0], sorted[sorted.length - 1]];
  else if (sorted.length === 1) { if (palm(sorted[0]).x < 0.5) pitch = sorted[0]; else valve = sorted[0]; }
  return swap ? { pitch: valve, valve: pitch } : { pitch, valve };
}

// Every written note in a trumpet's usual range with the fingering for it: [{ partial, valves, hz, written }].
// Shown on the page as a fingering chart.
export function fingeringChart() {
  const combos = [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]].map((v) => v.map(Boolean));
  const best = new Map();
  PARTIALS.forEach((_, p) => combos.forEach((valves) => {
    const hz = frequency(p, valves);
    const { written } = noteNames(hz);
    const drop = valveDrop(valves);
    const prior = best.get(written);
    if (!prior || drop < prior.drop) best.set(written, { partial: p, valves, hz, written, drop });
  }));
  return [...best.values()].sort((a, b) => a.hz - b.hz);
}
