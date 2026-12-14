// YouTube's IFrame Player API (https://developers.google.com/youtube/iframe_api_reference): loaded once, when a
// library song is first picked. Browser-only. No API key is needed to embed and control a video.

let loading = null;

export function loadYouTube() {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise((resolve, reject) => {
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { before?.(); resolve(window.YT); };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => { loading = null; reject(new Error("Couldn't load the YouTube player. Check the internet connection.")); };
    document.head.appendChild(script);
  });
  return loading;
}

// The 11-character video ID from a link or a bare ID ("https://youtu.be/dQw4w9WgXcQ", "...watch?v=...", "/shorts/...").
export function youtubeId(input) {
  const s = String(input || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : "";
}

// Player error codes, in words.
export function playerError(code) {
  if (code === 101 || code === 150) return "The owner of this video doesn't allow it to play on other sites. Try another upload of the song (a lyric video often works).";
  if (code === 100) return "That video was removed or made private.";
  if (code === 2) return "That isn't a valid YouTube video ID.";
  return `The YouTube player stopped with error ${code}.`;
}
