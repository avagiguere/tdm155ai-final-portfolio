// The edit, in song time. Everything else (audio master, video segments) is derived from this.
export const FPS = 24;
export const O = { bpm: 125.5, down0: 101.368 };           // Oasis downbeats: down0 + n·bar
export const M = { bpm: 80, down0: 22.546, shift: 80.996 }; // McGraw downbeats; chorus 1 repeats 81 s later
export const barO = (240 / O.bpm), barM = 240 / M.bpm;
export const oIn = O.down0 + 2 * barO;        // 105.192: two bars into the instrumental break
export const oFreeze = O.down0 + 52 * barO;   // 200.792: the hip-bump, on a downbeat
export const tape = 1.0, hush = 0.5;          // tape stop, then silence
export const mJumpFrom = M.down0 + 22 * barM; // 88.546: end of chorus 1 …
export const mJumpTo = mJumpFrom + M.shift;   // … continues from the same bar of chorus 2
export const mEnd = 266.69;
// Output time of each part.
export const T = {};
export const XF = 0.04; // crossfade at the McGraw jump
T.o0 = 0; T.o1 = oFreeze - oIn; T.link1 = T.o1 + tape + hush; T.m0 = T.link1; T.mJ = T.m0 + mJumpFrom - XF; T.end = T.mJ + (mEnd - mJumpTo);
// Sync offsets: camera time = song time + offset.
export const OFF = { bO: 1510.14, cM1: 963.28, cM2: 1009.394 };
