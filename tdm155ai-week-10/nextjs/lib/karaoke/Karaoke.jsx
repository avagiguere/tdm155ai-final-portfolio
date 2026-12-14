"use client";

// /karaoke: sing along with lyrics that light up in time, do the dance move each line asks for (the camera checks
// with MediaPipe Pose), and shout the call-outs (the mic checks with Web Speech). Every line goes to the stage as a
// surtitle, and every hit fires a sound.
//
// Two kinds of song:
//   the built-in "Lights Up" (lib/karaoke/song.js): original lyrics over the repo's house loop, played on the stage;
//   the library (lib/karaoke/library.js, plus songs added on the page): a YouTube video played with YouTube's
//   player, with time-stamped lyrics fetched from LRCLIB (lib/karaoke/lyrics.js). No lyrics are stored in the repo.
// Everything runs on one clock in seconds: the loop's own clock, or the video's current time.

import { useEffect, useRef, useState } from "react";
import { fireCue } from "../stage/stage.js";
import Stage from "../stage/Stage.jsx";
import StageBar from "../stage/StageBar.jsx";
import { speechSupported, words } from "../voice/speech.js";
import { startWebSpeech, useMic } from "../voice/mic.js";
import MicPicker from "../voice/MicPicker.jsx";
import { similar } from "../voice/follow.js";
import KaraokeCam from "./KaraokeCam.jsx";
import { MOVES } from "./moves.js";
import { song } from "./song.js";
import { library } from "./library.js";
import { autoPrompts, findLyrics, fromBeats, fromLRC } from "./lyrics.js";
import { loadYouTube, playerError, youtubeId } from "./youtube.js";

const HOLD_MS = 300; // hold a move this long to count it
const SING = 0.8; // the words light up across the first 80% of each line
const LAG = 1.5; // seconds: speech recognition runs late, so words still count this long after their line ends
const SPB = 60 / song.bpm; // seconds per beat of the built-in loop
const PALETTE = ["#1d1b4b", "#3b0f3f", "#0f3b3a", "#2a1d4b", "#10301c", "#40201a"];
const MUSIC_ID = "karaoke-music";
const BUILT_IN = { id: "lights-up", kind: "loop", title: song.title, artist: "Built-in house loop" };
const STORE_SONGS = "tdm155ai-karaoke-songs";
const STORE_PICK = "tdm155ai-karaoke-pick";
const STORE_OFFSET = "tdm155ai-karaoke-offset";
const norm = (w) => w.replace(/'/g, "");

function load(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } }
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }

const fresh = (lines) => lines.map(() => ({ sung: new Set(), move: false, say: false }));

function tally(lines, results) {
  let sung = 0, wordsTotal = 0, moves = 0, movesTotal = 0, says = 0, saysTotal = 0;
  lines.forEach((l, i) => {
    const r = results[i] || { sung: new Set() };
    sung += r.sung.size; wordsTotal += l.plain.filter(Boolean).length;
    if (l.move) { movesTotal++; if (r.move) moves++; }
    if (l.say) { saysTotal++; if (r.say) says++; }
  });
  const score = sung * 10 + moves * 100 + says * 100;
  const max = wordsTotal * 10 + movesTotal * 100 + saysTotal * 100;
  return { sung, wordsTotal, moves, movesTotal, says, saysTotal, score, max };
}

function grade(score, max) {
  const p = max ? score / max : 0;
  return p >= 0.9 ? "Superstar" : p >= 0.7 ? "Headliner" : p >= 0.45 ? "Opening act" : p >= 0.2 ? "Open mic" : "Shower singer";
}

export default function Karaoke() {
  const [custom, setCustom] = useState([]);
  const [pickId, setPickId] = useState(BUILT_IN.id);
  const songs = [BUILT_IN, ...library.map((s) => ({ ...s, kind: "youtube" })), ...custom.map((s) => ({ ...s, kind: "youtube", custom: true }))];
  const current = songs.find((s) => s.id === pickId) || BUILT_IN;

  const [phase, setPhase] = useState("loading"); // loading | error | ready | playing | paused | done
  const [lines, setLines] = useState([]);
  const [status, setStatus] = useState(null);
  const [source, setSource] = useState("");
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(-1);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [micSupported, setMicSupported] = useState(true);
  const mic = useMic();
  const [micState, setMicState] = useState("off");
  const [error, setError] = useState("");
  const [heard, setHeard] = useState("");
  const [log, setLog] = useState([]);
  const [pose, setPose] = useState({ moves: [], body: false });
  const [draft, setDraft] = useState({ link: "", title: "", artist: "" });
  const [addError, setAddError] = useState("");
  const [, redraw] = useState(0);

  // YouTube's callbacks keep the functions from the render that made the player, so everything they touch is a ref.
  const linesRef = useRef([]);
  const phaseRef = useRef("loading");
  const currentRef = useRef(current);
  const offsetRef = useRef(0);
  const micRef = useRef(mic); micRef.current = mic;
  const micOnRef = useRef(true); micOnRef.current = micOn && micSupported;
  const playerRef = useRef(null);
  const hostRef = useRef(null);
  const clock = useRef({ t0: 0, pausedAt: null }); // the loop's clock (performance.now)
  const results = useRef([]);
  const raf = useRef(0); // the clock's timer: a timer, not animation frames, so it keeps going when the window is covered (by the stage on the projector)
  const timeRef = useRef(-1);
  const lineRef = useRef(-1);
  const stopMic = useRef(null);
  const since = useRef(new Map()); // move name → when the camera started seeing it
  const poseKey = useRef("");

  const setPhaseBoth = (p) => { phaseRef.current = p; setPhase(p); };
  const setLinesBoth = (ls) => { linesRef.current = ls; results.current = fresh(ls); setLines(ls); };
  const note = (text) => setLog((l) => [{ key: `${Date.now()}-${Math.random()}`, t: new Date().toLocaleTimeString(), text }, ...l].slice(0, 30));

  useEffect(() => {
    setMicSupported(speechSupported());
    const saved = load(STORE_SONGS, []);
    setCustom(saved);
    const pick = load(STORE_PICK, BUILT_IN.id);
    if (pick === BUILT_IN.id || library.some((s) => s.id === pick) || saved.some((s) => s.id === pick)) setPickId(pick);
    fetch(song.track).catch(() => {}); // warm the cache, so the loop starts on time
    return () => { clearInterval(raf.current); stopMic.current?.(); };
  }, []);

  // Where the song is, in seconds. Library songs: the video's time minus the lyrics offset.
  const songTime = () => {
    if (currentRef.current.kind === "youtube") return (playerRef.current?.getCurrentTime?.() ?? 0) - offsetRef.current;
    const c = clock.current;
    return ((c.pausedAt ?? performance.now()) - c.t0) / 1000;
  };

  const hit = (kind, i, how) => {
    const r = results.current[i];
    const l = linesRef.current[i];
    if (!r || !l || r[kind]) return;
    r[kind] = true;
    if (kind === "move") {
      fireCue({ id: "karaoke-hit", label: "Move!", kind: "sound", src: "/samples/ping.mp3", options: { volume: 0.7 } });
      note(`${MOVES[l.move]?.emoji} ${MOVES[l.move]?.label}: nailed it (${how})`);
    } else {
      fireCue({ id: "karaoke-say", label: "Shout!", kind: "sound", src: "/samples/thump.mp3", options: { volume: 1 } });
      note(`📣 “${l.say}”: heard it (${how})`);
    }
    redraw((n) => n + 1);
  };

  const startLine = (l) => {
    const m = l.move && MOVES[l.move];
    const prompt = m ? `${m.emoji} ${m.label.toUpperCase()} · ` : l.say ? "📣 " : "";
    fireCue({ id: "karaoke-line", label: `Line ${l.i + 1}`, kind: "text", src: `${prompt}${l.text}`, options: { size: "5.5vw", fadeIn: 0.15, background: l.color || PALETTE[l.i % PALETTE.length] } });
    if (l.cue) fireCue(l.cue);
  };

  const onPose = (moves, body) => {
    const t = performance.now();
    for (const name of moves) if (!since.current.has(name)) since.current.set(name, t);
    for (const name of [...since.current.keys()]) if (!moves.includes(name)) since.current.delete(name);
    const key = `${body}:${moves.join(",")}`;
    if (key !== poseKey.current) { poseKey.current = key; setPose({ moves, body }); }
  };

  // Words the recognizer heard count for every line that's up now (or just finished: recognition lags).
  const onResult = (r) => {
    if (phaseRef.current !== "playing") return;
    setHeard(r.text);
    const t = timeRef.current;
    const heardWords = words(r.text).map(norm);
    const matches = (w) => heardWords.some((h) => similar(h, w) >= 0.72);
    linesRef.current.forEach((l, i) => {
      if (t < l.start - 0.5 || t > l.end + LAG) return;
      const res = results.current[i];
      l.plain.forEach((w, k) => { if (w && !res.sung.has(k) && matches(w)) res.sung.add(k); });
      if (l.say && !res.say && words(l.say).map(norm).every(matches)) hit("say", i, "the mic");
    });
  };

  const tick = () => {
    const ls = linesRef.current;
    const t = songTime();
    timeRef.current = t;
    const playing = phaseRef.current === "playing";
    const i = ls.findIndex((l) => t >= l.start && t < l.end);
    if (i !== lineRef.current) { lineRef.current = i; if (i >= 0 && playing) startLine(ls[i]); }
    if (playing && i >= 0 && ls[i].move && !results.current[i]?.move) {
      const s = since.current.get(ls[i].move);
      if (s && performance.now() - s >= HOLD_MS) hit("move", i, "the camera");
    }
    setNow(t);
    if (playing && currentRef.current.kind === "loop" && ls.length && t >= ls[ls.length - 1].end + 1) { finish(); return; }
  };

  const beginRun = () => {
    results.current = fresh(linesRef.current);
    lineRef.current = -1;
    setLog([]); setHeard(""); setError("");
    setPhaseBoth("playing");
    fireCue({ id: "karaoke-line", label: "Title", kind: "text", src: currentRef.current.title, options: { size: "9vw", fadeIn: 0.3, background: "#000" } });
    note(`▶ ${currentRef.current.title}`);
    clearInterval(raf.current);
    raf.current = setInterval(tick, 33);
    if (micOnRef.current && !stopMic.current) {
      setMicState("starting");
      startWebSpeech(micRef.current, { onResult, onState: setMicState, onError: (e) => setError(e.message) }).then((stop) => {
        if (phaseRef.current === "playing" || phaseRef.current === "paused") stopMic.current = stop; else stop();
      });
    }
  };

  const finish = (early = false) => {
    clearInterval(raf.current);
    stopMic.current?.(); stopMic.current = null; setMicState("off");
    if (currentRef.current.kind === "loop") fireCue({ id: MUSIC_ID, label: "Music out", kind: "stop", options: { target: MUSIC_ID, fadeOut: 2 } });
    else if (early) playerRef.current?.pauseVideo?.();
    setPhaseBoth("done");
    const t = tally(linesRef.current, results.current);
    if (!early) fireCue({ id: "karaoke-line", label: "Score", kind: "text", src: `${grade(t.score, t.max)} · ${t.score} points`, options: { size: "7vw", fadeIn: 0.6, background: "#000" } });
    note(early ? "■ Stopped." : `Finished: ${t.score} of ${t.max} points.`);
  };

  const playLoop = (at) => {
    clock.current = { t0: performance.now() - at * 1000, pausedAt: null };
    fireCue({ id: MUSIC_ID, label: "Backing track", kind: "sound", src: song.track, options: { loop: true, volume: song.volume ?? 0.8 } });
  };

  const start = () => {
    if (currentRef.current.kind === "loop") { playLoop(0); beginRun(); return; }
    const p = playerRef.current;
    if (!p) return;
    if (phaseRef.current === "done") p.seekTo(0, true);
    p.playVideo(); // the player's PLAYING event starts the run
  };

  const pause = () => {
    if (phaseRef.current !== "playing") return;
    if (currentRef.current.kind === "loop") {
      clock.current.pausedAt = performance.now();
      fireCue({ id: MUSIC_ID, label: "Music paused", kind: "stop", options: { target: MUSIC_ID, fadeOut: 0.2 } });
    } else playerRef.current?.pauseVideo?.();
    setPhaseBoth("paused");
    note("⏸ Paused");
  };

  // The loop starts again from its first beat, so pick up a bar before the line you were on: the beat stays in step.
  const resume = () => {
    if (phaseRef.current !== "paused") return;
    if (currentRef.current.kind === "loop") {
      const ls = linesRef.current, t = songTime();
      const i = ls.findIndex((l) => t < l.end);
      playLoop(i >= 0 ? Math.max(0, ls[i].start - 4 * SPB) : t);
      lineRef.current = -1;
    } else playerRef.current?.playVideo?.();
    setPhaseBoth("playing");
    note("▶ Resumed");
  };

  const onPlayerState = (state) => {
    const ph = phaseRef.current;
    if (state === 1) { if (ph === "ready" || ph === "done") beginRun(); else if (ph === "paused") { setPhaseBoth("playing"); note("▶ Resumed"); } }
    else if (state === 2) { if (ph === "playing") { setPhaseBoth("paused"); note("⏸ Paused"); } }
    else if (state === 0) { if (ph === "playing" || ph === "paused") finish(); }
  };

  // Load the picked song: its lines, and for a library song the YouTube player and its synced lyrics.
  useEffect(() => {
    const cur = current;
    currentRef.current = cur;
    clearInterval(raf.current);
    stopMic.current?.(); stopMic.current = null; setMicState("off");
    lineRef.current = -1; timeRef.current = -1; setNow(-1);
    setSource(""); setLog([]); setHeard("");
    const off = load(STORE_OFFSET, {})[cur.id] ?? cur.offset ?? 0;
    offsetRef.current = off; setOffset(off);
    if (cur.kind === "loop") { setLinesBoth(fromBeats(song)); setStatus(null); setPhaseBoth("ready"); return undefined; }

    setLinesBoth([]); setPhaseBoth("loading");
    setStatus({ tone: "muted", text: "Loading the video…" });
    let cancelled = false, player = null;
    loadYouTube().then((YT) => {
      if (cancelled || !hostRef.current) return;
      const el = document.createElement("div");
      hostRef.current.replaceChildren(el);
      player = new YT.Player(el, {
        videoId: cur.youtube, width: "100%", height: "100%",
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: async () => {
            if (cancelled) return;
            playerRef.current = player;
            setStatus({ tone: "muted", text: "Finding time-stamped lyrics…" });
            try {
              const found = await findLyrics({ title: cur.title, artist: cur.artist, duration: player.getDuration() });
              if (cancelled) return;
              setLinesBoth(autoPrompts(fromLRC(found.entries), Object.keys(MOVES), { moves: cur.moves }));
              setSource(found.source);
              setStatus(null);
              setPhaseBoth("ready");
            } catch (e) { if (!cancelled) { setStatus({ tone: "error", text: e.message }); setPhaseBoth("error"); } }
          },
          onStateChange: (e) => { if (!cancelled) onPlayerState(e.data); },
          onError: (e) => { if (!cancelled) { setStatus({ tone: "error", text: playerError(e.data) }); setPhaseBoth("error"); } },
        },
      });
    }).catch((e) => { if (!cancelled) { setStatus({ tone: "error", text: e.message }); setPhaseBoth("error"); } });
    return () => {
      cancelled = true;
      try { player?.destroy(); } catch {}
      playerRef.current = null;
      hostRef.current?.replaceChildren();
    };
  }, [current.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Space or P: start, pause, resume. M: the move is done. S: the shout is heard (no camera or mic).
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, select")) return;
      const ph = phaseRef.current;
      if (e.code === "Space" || e.key === "p" || e.key === "P") {
        e.preventDefault();
        if (ph === "playing") pause(); else if (ph === "paused") resume(); else if (ph === "ready" || ph === "done") start();
        return;
      }
      const i = lineRef.current;
      if (ph !== "playing" || i < 0) return;
      const l = linesRef.current[i];
      if ((e.key === "m" || e.key === "M") && l?.move) hit("move", i, "the M key");
      if ((e.key === "s" || e.key === "S") && l?.say) hit("say", i, "the S key");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const busy = phase === "playing" || phase === "paused";
  const pick = (id) => { if (busy) return; setPickId(id); save(STORE_PICK, id); };
  const addSong = (e) => {
    e.preventDefault();
    const youtube = youtubeId(draft.link);
    if (!youtube) { setAddError("That doesn't look like a YouTube link or video ID."); return; }
    if (!draft.title.trim() || !draft.artist.trim()) { setAddError("Add the title and the artist: they're how the lyrics are found."); return; }
    const entry = { id: `yt-${youtube}`, title: draft.title.trim(), artist: draft.artist.trim(), youtube };
    const next = [...custom.filter((s) => s.id !== entry.id), entry];
    setCustom(next); save(STORE_SONGS, next);
    setDraft({ link: "", title: "", artist: "" }); setAddError("");
    pick(entry.id);
  };
  const removeSong = (id) => {
    const next = custom.filter((s) => s.id !== id);
    setCustom(next); save(STORE_SONGS, next);
    if (pickId === id) pick(BUILT_IN.id);
  };
  const nudge = (d) => {
    const v = Math.round((offsetRef.current + d) * 100) / 100;
    offsetRef.current = v; setOffset(v);
    save(STORE_OFFSET, { ...load(STORE_OFFSET, {}), [current.id]: v });
  };

  // What to show.
  const t = now;
  const isLoop = current.kind === "loop";
  const idx = lines.findIndex((l) => t >= l.start && t < l.end);
  const line = idx >= 0 ? lines[idx] : null;
  const upcoming = line ? lines[idx + 1] : lines.find((l) => l.start > t);
  const sweep = line ? ((t - line.start) / (line.end - line.start) / SING) * line.tokens.length : 0;
  const res = line ? results.current[idx] : null;
  const move = line?.move && MOVES[line.move];
  const holdStart = move ? since.current.get(line.move) : null;
  const hold = res?.move ? 1 : holdStart ? Math.min(1, (performance.now() - holdStart) / HOLD_MS) : 0;
  const score = tally(lines, results.current);
  const length = isLoop ? (lines[lines.length - 1]?.end || 1) : (playerRef.current?.getDuration?.() || lines[lines.length - 1]?.end || 1);
  const songPct = Math.max(0, Math.min(100, (t / length) * 100));
  const untilWords = upcoming ? upcoming.start - t : 0;
  const loopCount = isLoop && lines.length && t < lines[0].start ? Math.ceil((lines[0].start - t) / SPB) : 0;

  return (
    <div className="ctl-grid">
      <div>
        <div className="kara-screen" style={{ "--kara-bg": line?.color || (line ? PALETTE[line.i % PALETTE.length] : "#0b0b10") }}>
          <div className="kara-top">
            <span>{current.title}{isLoop ? "" : ` · ${current.artist}`}</span>
            <span className="kara-score">{score.score} pts</span>
          </div>
          <div className="kara-progress"><span style={{ width: `${busy || phase === "done" ? songPct : 0}%` }} /></div>

          {(phase === "loading" || phase === "error") && (
            <div className="kara-center">
              <p className="kara-big">{phase === "error" ? "😬" : "🎧"}</p>
              <p className={phase === "error" ? "kara-sub kara-error" : "kara-sub"}>{status?.text || "Loading…"}</p>
            </div>
          )}

          {phase === "ready" && (
            <div className="kara-center">
              <p className="kara-big">🎤 {current.title}</p>
              <p className="kara-sub">{lines.length} lines · {lines.filter((l) => l.move).length} dance moves · {lines.filter((l) => l.say).length} shout-outs. Sing the words as they light up, do the moves, shout the call-outs.</p>
              <button className="ctl-btn primary kara-go" onClick={start}>Start the song</button>
              <p className="kara-sub kara-small">Space pauses and resumes.</p>
            </div>
          )}

          {phase === "done" && (
            <div className="kara-center">
              <p className="kara-big">{grade(score.score, score.max)}</p>
              <p className="kara-sub">{score.score} of {score.max} points · words sung {score.sung}/{score.wordsTotal} · moves {score.moves}/{score.movesTotal} · shouts {score.says}/{score.saysTotal}</p>
              <button className="ctl-btn primary kara-go" onClick={start}>Sing it again</button>
            </div>
          )}

          {busy && !line && (
            <div className="kara-center">
              {loopCount > 0
                ? <p className="kara-count" key={loopCount}>{loopCount <= 4 ? loopCount : "Get ready"}</p>
                : <>
                    <p className="kara-count kara-note">♪</p>
                    {upcoming && <p className="kara-sub">words in {Math.max(0, Math.ceil(untilWords))}s</p>}
                  </>}
            </div>
          )}

          {busy && line && (
            <div className="kara-stage">
              <div className="kara-prompts">
                {move && (
                  <div className={`kara-prompt${res.move ? " is-hit" : ""}`}>
                    <span className="kara-emoji">{move.emoji}</span>
                    <div>
                      <strong>{res.move ? "Nailed it!" : move.label}</strong>
                      <small>{move.how}</small>
                      <span className="kara-hold"><span style={{ width: `${hold * 100}%` }} /></span>
                    </div>
                  </div>
                )}
                {line.say && (
                  <div className={`kara-prompt is-say${res.say ? " is-hit" : ""}`}>
                    <span className="kara-emoji">📣</span>
                    <div>
                      <strong>{res.say ? "Loud and clear!" : `Shout “${line.say.toUpperCase()}!”`}</strong>
                      <small>{micOn ? "The mic is listening" : "Mic off: press S"}</small>
                    </div>
                  </div>
                )}
              </div>
              <p className="kara-line">
                {line.tokens.map((w, k) => (
                  <span key={k} className={res.sung.has(k) ? "kara-word is-sung" : "kara-word"} style={{ "--p": `${Math.max(0, Math.min(1, sweep - k)) * 100}%` }}>{w} </span>
                ))}
              </p>
            </div>
          )}

          {busy && upcoming && (
            <p className="kara-next">
              <span>Next:</span> {upcoming.move && <b>{MOVES[upcoming.move]?.emoji} {MOVES[upcoming.move]?.label} · </b>}{upcoming.say && <b>📣 · </b>}{upcoming.text}
            </p>
          )}

          {phase === "paused" && (
            <button className="kara-paused" onClick={resume}>
              <strong>⏸ Paused</strong>
              <span>Click, or press Space, to carry on{isLoop ? " (from a bar before this line)" : ""}</span>
            </button>
          )}
        </div>

        <div className="ctl-panel">
          <div className="ctl-row">
            {!busy && <button className="ctl-btn primary" onClick={start} disabled={phase !== "ready" && phase !== "done"}>{phase === "done" ? "Sing it again" : "Start the song"}</button>}
            {phase === "playing" && <button className="ctl-btn primary" onClick={pause} title="Space">⏸ Pause</button>}
            {phase === "paused" && <button className="ctl-btn primary" onClick={resume} title="Space">▶ Resume</button>}
            {busy && <button className="ctl-btn" onClick={() => finish(true)}>■ Stop</button>}
            <button className={camOn ? "ctl-btn on" : "ctl-btn"} onClick={() => setCamOn((v) => !v)}>{camOn ? "📷 Camera on (moves are checked)" : "📷 Turn on the camera"}</button>
            <label className="ctl-note ctl-row"><input type="checkbox" checked={micOn} onChange={(e) => setMicOn(e.target.checked)} disabled={busy || !micSupported} /> 🎤 Listen with the mic {micSupported ? "" : "(needs Chrome)"}</label>
          </div>
          {!isLoop && (
            <div className="ctl-row kara-nudge">
              <span className="ctl-note">Lyrics timing{offset ? ` (${offset > 0 ? "+" : ""}${offset.toFixed(2)} s)` : ""}:</span>
              <button className="ctl-btn" onClick={() => nudge(0.25)} title="The words light up before the singer gets there">Words too early</button>
              <button className="ctl-btn" onClick={() => nudge(-0.25)} title="The words light up after the singer">Words too late</button>
              {offset !== 0 && <button className="ctl-btn" onClick={() => nudge(-offset)}>Reset</button>}
            </div>
          )}
          <p className="ctl-note">Space or P pauses. No camera or mic? Press <code>M</code> when you do the move and <code>S</code> when you shout. {isLoop ? <>Change this song in <code>lib/karaoke/song.js</code>.</> : <>Moves and shout-outs for library songs are added automatically (<code>autoPrompts</code> in <code>lib/karaoke/lyrics.js</code>).</>} The moves are defined in <code>lib/karaoke/moves.js</code>.</p>
          {micOn && !isLoop && <p className="ctl-note">🎧 Wear headphones, so the mic hears you and not the record.</p>}
          {micOn && <MicPicker mic={mic} disabled={busy} webSpeech />}
          {micOn && <p className="ctl-note">Mic: {micState} · Heard: <span style={{ color: "var(--ink)" }}>{heard || "…"}</span></p>}
          {error && <p className="ctl-note" style={{ color: "var(--error)" }}>{error}</p>}
        </div>

        <div className="ctl-panel">
          <h2>Song library</h2>
          <div className="kara-library">
            {songs.map((s) => (
              <div key={s.id} className={s.id === current.id ? "kara-song is-on" : "kara-song"}>
                <button className="kara-pick" onClick={() => pick(s.id)} disabled={busy && s.id !== current.id}>
                  <strong>{s.title}</strong>
                  <small>{s.artist}{s.custom ? " · added by you" : ""}</small>
                </button>
                {s.custom && <button className="kara-remove" onClick={() => removeSong(s.id)} disabled={busy} title="Remove from the library" aria-label={`Remove ${s.title}`}>×</button>}
              </div>
            ))}
          </div>
          <details className="kara-add">
            <summary>Add a song from YouTube</summary>
            <form onSubmit={addSong}>
              <input className="ctl-input" placeholder="YouTube link or video ID" value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} />
              <input className="ctl-input" placeholder="Song title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <input className="ctl-input" placeholder="Artist" value={draft.artist} onChange={(e) => setDraft({ ...draft, artist: e.target.value })} />
              <button className="ctl-btn primary" type="submit" disabled={busy}>Add and pick it</button>
            </form>
            {addError && <p className="ctl-note" style={{ color: "var(--error)" }}>{addError}</p>}
            <p className="ctl-note">Saved in this browser. The title and artist are used to find time-stamped lyrics. To share a song with the class, add it to <code>lib/karaoke/library.js</code>.</p>
          </details>
          <p className="ctl-note">Videos play with YouTube's player. Lyrics come from <a href="https://lrclib.net" target="_blank" rel="noreferrer">LRCLIB</a>, an open lyrics database, when you pick a song{source ? <>: matched to <b>{source}</b></> : ""}.</p>
        </div>

        {camOn && (
          <div className="ctl-panel">
            <h2>Camera · step back so it sees you from the waist up</h2>
            <KaraokeCam onPose={onPose} target={phase === "playing" ? line?.move : null} />
            <div className="kara-chips">
              {Object.entries(MOVES).map(([name, m]) => (
                <span key={name} className={pose.moves.includes(name) ? "kara-chip is-on" : "kara-chip"} title={m.how}>{m.emoji} {m.label}</span>
              ))}
            </div>
            <p className="ctl-note">{pose.body ? "Practice: the moves you're doing light up." : "No body in view yet."}</p>
          </div>
        )}
      </div>

      <div>
        {!isLoop && (
          <div className="ctl-panel">
            <h2>Video</h2>
            <div className="kara-video" ref={hostRef} />
            <p className="ctl-note">The sound plays from this page. The stage window gets the lyrics.</p>
          </div>
        )}
        <div className="ctl-panel">
          <h2>Stage</h2>
          <StageBar />
          <div style={{ marginTop: 14 }}><Stage preview /></div>
          <p className="ctl-note">Every line goes to the stage as a surtitle, with its move. Open the stage window on the projector for a crowd.</p>
        </div>
        <div className="ctl-panel">
          <h2>Score</h2>
          <dl className="kara-tally">
            <div><dt>Words sung</dt><dd>{score.sung} / {score.wordsTotal}</dd></div>
            <div><dt>Moves</dt><dd>{score.moves} / {score.movesTotal}</dd></div>
            <div><dt>Shouts</dt><dd>{score.says} / {score.saysTotal}</dd></div>
            <div><dt>Points</dt><dd>{score.score} / {score.max}</dd></div>
          </dl>
        </div>
        <div className="ctl-panel">
          <h2>Happened</h2>
          <ul className="ctl-log">
            {log.map((l) => <li key={l.key}>{l.t} {l.text}</li>)}
            {!log.length && <li>Nothing yet. Start the song.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
