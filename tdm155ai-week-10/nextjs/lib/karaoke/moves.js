// Dance moves for /karaoke, read from MediaPipe Pose's 33 body points (lib/cv/mediapipe.js, model "pose").
// Each move is a test on one frame's points: true while the body is in that position. Distances are measured in
// shoulder widths, so it works near or far from the camera. "Left" and "right" are the dancer's own left and right,
// whether or not the video is mirrored.
//
// Add a move: give it a name, a label, an emoji, a one-line how-to, and a test. Then use its name as `move:` in
// lib/karaoke/song.js. Points: 0 nose, 11/12 left/right shoulder, 13/14 elbows, 15/16 wrists, 23/24 hips.

const SEEN = 0.5; // how sure the model must be that it can see a point

function seen(...points) {
  return points.every((p) => p && (p.visibility ?? 1) > SEEN);
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// The named points and the body's scale, or null if the shoulders aren't in view.
export function body(points) {
  if (!points || points.length < 25) return null;
  const [nose, ls, rs, lw, rw, lh, rh] = [0, 11, 12, 15, 16, 23, 24].map((i) => points[i]);
  if (!seen(ls, rs)) return null;
  const sw = dist(ls, rs);
  if (sw < 0.03) return null;
  // +1 when the dancer's left shoulder is further right in the picture (facing an unmirrored camera), else -1.
  const side = Math.sign(ls.x - rs.x) || 1;
  return { nose, ls, rs, lw, rw, lh, rh, sw, side };
}

function lean(b) {
  if (!seen(b.lh, b.rh)) return 0;
  const s = mid(b.ls, b.rs), h = mid(b.lh, b.rh);
  return ((s.x - h.x) * b.side) / b.sw; // + = toward the dancer's left
}

export const MOVES = {
  armsUp: {
    label: "Arms up", emoji: "🙌", how: "Both hands above your head",
    test: (b) => seen(b.lw, b.rw, b.nose) && b.lw.y < b.nose.y && b.rw.y < b.nose.y,
  },
  leftUp: {
    label: "Left hand up", emoji: "🫲", how: "Your left hand above your head, the right one down",
    test: (b) => seen(b.lw, b.nose) && b.lw.y < b.nose.y && !(seen(b.rw) && b.rw.y < b.rs.y),
  },
  rightUp: {
    label: "Right hand up", emoji: "🫱", how: "Your right hand above your head, the left one down",
    test: (b) => seen(b.rw, b.nose) && b.rw.y < b.nose.y && !(seen(b.lw) && b.lw.y < b.ls.y),
  },
  armsOut: {
    label: "Arms out", emoji: "✈️", how: "Both arms straight out to the sides, at shoulder height",
    test: (b) => seen(b.lw, b.rw)
      && Math.abs(b.lw.y - b.ls.y) < 0.7 * b.sw && Math.abs(b.rw.y - b.rs.y) < 0.7 * b.sw
      && (b.lw.x - b.ls.x) * b.side > 0.9 * b.sw && (b.rs.x - b.rw.x) * b.side > 0.9 * b.sw,
  },
  clap: {
    label: "Clap", emoji: "👏", how: "Bring your hands together in front of you",
    test: (b) => seen(b.lw, b.rw) && dist(b.lw, b.rw) < 0.45 * b.sw,
  },
  handsOnHead: {
    label: "Hands on head", emoji: "🤯", how: "Both hands on top of your head",
    test: (b) => seen(b.lw, b.rw, b.nose)
      && dist(b.lw, b.nose) < 1.1 * b.sw && dist(b.rw, b.nose) < 1.1 * b.sw
      && b.lw.y < b.ls.y && b.rw.y < b.rs.y,
  },
  leanLeft: {
    label: "Lean left", emoji: "↖️", how: "Tip your shoulders over to your left",
    test: (b) => lean(b) > 0.3,
  },
  leanRight: {
    label: "Lean right", emoji: "↗️", how: "Tip your shoulders over to your right",
    test: (b) => lean(b) < -0.3,
  },
};

// The names of every move the body is doing in this frame (raw points straight from the model).
export function detectMoves(points) {
  const b = body(points);
  if (!b) return [];
  return Object.entries(MOVES).filter(([, m]) => m.test(b)).map(([name]) => name);
}
