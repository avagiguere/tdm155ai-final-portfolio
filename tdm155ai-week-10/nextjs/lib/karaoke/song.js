// THE FILE TO CHANGE for /karaoke: the song, line by line, with the dance moves and shout-outs prompted on each line.
//
// Each line lasts `beatsPerLine` beats (or its own `beats`). The words light up across the line like karaoke.
// Optional on a line:
//   move   a dance move the camera checks for during that line (names in lib/karaoke/moves.js:
//          armsUp, leftUp, rightUp, armsOut, clap, handsOnHead, leanLeft, leanRight)
//   say    a word or phrase the singer has to shout during that line (the mic checks for it)
//   color  the stage background while the line is up
//   cue    any extra stage cue to fire when the line starts (lib/stage/README.md), e.g. a sound or a video
//
// "Lights Up": original lyrics written for this repo (2026), free to use. The backing track is the repo's own
// 124 BPM house loop (public/samples/loop-house.wav). Use your own music in the repo-root _media/ folder
// (track: "/media/your-song.mp3") and set bpm to match it.

export const song = {
  title: "Lights Up",
  track: "/samples/loop-house.wav",
  bpm: 124,
  volume: 0.8,
  countIn: 8, // beats of music before the first line
  beatsPerLine: 8, // two bars
  lines: [
    { text: "The room goes dark, the bass comes in" },
    { text: "I hear the city breathing slow" },
    { text: "Put your hands up to the light", move: "armsUp", color: "#3b2a00" },
    { text: "And let the whole room know" },
    { text: "Everybody say: Hey!", say: "hey", color: "#4b1022" },
    { text: "Lean left, the floor is tipping", move: "leanLeft" },
    { text: "Lean right, we're slipping through", move: "leanRight" },
    { text: "Arms out wide like you're a plane", move: "armsOut", color: "#0f2f4b" },
    { text: "Flying over something new", cue: { id: "karaoke-wind", label: "Wind", kind: "sound", src: "/samples/wind.mp3", options: { volume: 0.5, fadeIn: 1, fadeOut: 2 } } },
    { text: "Clap it, clap it, keep the beat", move: "clap" },
    { text: "Say it louder: Go!", say: "go", color: "#4b1022" },
    { text: "One hand reaching for the moon", move: "rightUp", cue: { id: "karaoke-moon", label: "Moon", kind: "sound", src: "/samples/chord.mp3", options: { volume: 0.5, fadeOut: 2 } } },
    { text: "The other hand is reaching more", move: "leftUp" },
    { text: "Hands on your head, can you believe", move: "handsOnHead" },
    { text: "Everybody: Lights up!", say: "lights up", color: "#5a4000" },
    { text: "Lights up, and we're on the floor", move: "armsUp", color: "#5a4000" },
  ],
};
