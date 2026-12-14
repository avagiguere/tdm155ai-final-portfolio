// THE SONG LIBRARY for /karaoke: known songs, by their YouTube video ID (the 11 characters after "watch?v=").
// No lyrics live in this repo: when you pick a song, the page plays the official video with YouTube's player and
// fetches its time-stamped (synced) lyrics from LRCLIB (https://lrclib.net), a free, open lyrics database, matched
// by title, artist, and length. Dance moves and shout-outs are added automatically (lib/karaoke/lyrics.js), or set
// `moves` here: line number (from 1) → move name from lib/karaoke/moves.js.
//
// Add a song: copy a line, change the title, artist, and youtube ID. Pick a video that allows embedding (most
// official videos do; if not, the page says so). `offset`: seconds the video runs ahead of the lyrics (a long
// intro); you can also nudge it on the page while singing.
//
// Every ID below was checked on 2026-11-11 against YouTube's oEmbed (embeddable, the title matches).

export const library = [
  { id: "never-gonna", title: "Never Gonna Give You Up", artist: "Rick Astley", youtube: "dQw4w9WgXcQ" },
  { id: "uptown-funk", title: "Uptown Funk", artist: "Mark Ronson", youtube: "OPf0YbXqDm0" },
  { id: "happy", title: "Happy", artist: "Pharrell Williams", youtube: "ZbZSe6N_BXs" },
  { id: "ymca", title: "Y.M.C.A.", artist: "Village People", youtube: "CS9OO0S5w2k" },
  { id: "macarena", title: "Macarena", artist: "Los Del Rio", youtube: "zWaymcVmJ-A" },
  { id: "september", title: "September", artist: "Earth, Wind & Fire", youtube: "Gs069dndIYk" },
  { id: "dancing-queen", title: "Dancing Queen", artist: "ABBA", youtube: "xFrGuyw1V8s" },
  { id: "stayin-alive", title: "Stayin' Alive", artist: "Bee Gees", youtube: "I_izvAbhExY" },
  { id: "wanna-dance", title: "I Wanna Dance with Somebody (Who Loves Me)", artist: "Whitney Houston", youtube: "eH3giaIzONA" },
  { id: "billie-jean", title: "Billie Jean", artist: "Michael Jackson", youtube: "Zi_XLOBDo_Y" },
  { id: "take-on-me", title: "Take On Me", artist: "a-ha", youtube: "djV11Xbc914" },
  { id: "girls-fun", title: "Girls Just Want to Have Fun", artist: "Cyndi Lauper", youtube: "PIb6AZdTr-A" },
  { id: "wannabe", title: "Wannabe", artist: "Spice Girls", youtube: "gJLIiF15wjQ" },
  { id: "call-me-maybe", title: "Call Me Maybe", artist: "Carly Rae Jepsen", youtube: "fWNaR-rxAic" },
  { id: "shake-it-off", title: "Shake It Off", artist: "Taylor Swift", youtube: "nfWlot6h_JM" },
  { id: "dont-stop", title: "Don't Stop Believin'", artist: "Journey", youtube: "1k8craCGpgs" },
  { id: "bohemian", title: "Bohemian Rhapsody", artist: "Queen", youtube: "fJ9rUzIMcZQ" },
  { id: "despacito", title: "Despacito", artist: "Luis Fonsi", youtube: "kJQP7kiw5Fk" },
];
