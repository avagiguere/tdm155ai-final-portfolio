"use client";

// /teleprompter: the operator page. The prompter listens to the talent (Web Speech, free, in Chrome) and scrolls to
// keep their place on the reading line. It holds still while they ad-lib and catches up when they return to the
// script, even several words or lines later (lib/voice/follow.js). The talent window (/teleprompter/display) shows the
// same thing full screen, mirrored for a glass rig if you like, kept in step over a BroadcastChannel.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { speechSupported, words } from "../voice/speech.js";
import { startWebSpeech, useMic } from "../voice/mic.js";
import { startOpenAILive } from "../voice/openai-live.js";
import MicPicker from "../voice/MicPicker.jsx";
import Prompter, { CHANNEL, DEFAULT_SETTINGS } from "./Prompter.jsx";
import { parsePrompt, sample } from "./script.js";
import { canon, followSpeech, matchList, prepareHeard, resync, toMatch, toScript } from "./match.js";
import { createEffects } from "./effects.js";
import Program from "./Program.jsx";

const SCRIPT_STORE = "tdm155ai-prompter-script";
const SETTINGS_STORE = "tdm155ai-prompter-settings";
const ENGINE_STORE = "tdm155ai-prompter-engine";
const HOLD_AFTER_MS = 2500; // talking this long without moving forward = off script
const LOST_AFTER_WORDS = 6; // this many heard words without moving: look for the reader anywhere in the script
const LANGS = [["en-US", "English (US)"], ["en-GB", "English (UK)"], ["en-AU", "English (Australia)"], ["en-CA", "English (Canada)"], ["en-IN", "English (India)"], ["es-ES", "Español"], ["fr-FR", "Français"]];

const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export default function Teleprompter() {
  const [source, setSource] = useState(sample);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [pos, setPos] = useState(0);
  const [state, setState] = useState("off");
  const [error, setError] = useState("");
  const [heard, setHeard] = useState("");
  const [supported, setSupported] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [offScript, setOffScript] = useState(false);
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [talentOpen, setTalentOpen] = useState(false);
  const mic = useMic();
  const [engine, setEngine] = useState("webspeech");
  const [lang, setLang] = useState("en-US");
  const [heardWords, setHeardWords] = useState([]); // the latest phrase, word by word, and whether each is in the script nearby
  const [found, setFound] = useState(""); // the latest "lost you, found you" note
  const parsed = useMemo(() => parsePrompt(source), [source]);
  const ml = useMemo(() => matchList(parsed.list), [parsed]);
  const parsedRef = useRef(parsed);
  parsedRef.current = parsed;
  const mlRef = useRef(ml);
  mlRef.current = ml;
  const fx = useMemo(() => createEffects(), []); // on-screen effects (./effects.js), drawn by <Program>
  const [programOn, setProgramOn] = useState(false);
  const [layout, setLayout] = useState("side"); // side | stack | overlay
  useEffect(() => { try { const l = localStorage.getItem("tdm155ai-prompter-layout"); if (l) setLayout(l); } catch {} }, []);
  const chooseLayout = (l) => { setLayout(l); try { localStorage.setItem("tdm155ai-prompter-layout", l); } catch {} };
  const [fxLog, setFxLog] = useState([]);
  const firedCues = useRef(new Set()); // script words whose [[effects]] have fired
  useEffect(() => fx.onFire((e) => setFxLog((l) => [{ key: `${Date.now()}-${Math.random()}`, t: new Date().toLocaleTimeString(), ...e }, ...l].slice(0, 12))), [fx]);
  const committed = useRef(0); // the place, in the match list (lib/teleprompter/match.js)
  const sinceMove = useRef(0); // heard words since the place last moved
  const seenLen = useRef(new Map()); // how many words of each phrase were already counted
  const bases = useRef(new Map());
  const lastMove = useRef(0);
  const lastHeard = useRef(0);
  const stopRef = useRef(null);
  const simRef = useRef(null);
  const channel = useRef(null);
  const startWord = useRef(0);

  // Load the saved script and settings.
  useEffect(() => {
    setSupported(speechSupported());
    try {
      const saved = localStorage.getItem(SCRIPT_STORE); if (saved) setSource(saved);
      const st = JSON.parse(localStorage.getItem(SETTINGS_STORE) || "null"); if (st) setSettings({ ...DEFAULT_SETTINGS, ...st });
      const en = JSON.parse(localStorage.getItem(ENGINE_STORE) || "null"); if (en) { setEngine(en.engine || "webspeech"); setLang(en.lang || "en-US"); }
    } catch {}
  }, []);
  const change = (patch) => setSettings((s) => { const next = { ...s, ...patch }; try { localStorage.setItem(SETTINGS_STORE, JSON.stringify(next)); } catch {} return next; });

  // Keep the talent window in step: send the whole state on every change, and when a window says hello.
  const snapshot = useRef(null);
  snapshot.current = { type: "state", source, pos, settings, offScript };
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return undefined;
    const ch = new BroadcastChannel(CHANNEL);
    channel.current = ch;
    let seen = 0;
    ch.onmessage = (e) => {
      if (e.data?.type === "hello") ch.postMessage(snapshot.current);
      if (e.data?.type === "hello" || e.data?.type === "here") { seen = Date.now(); setTalentOpen(true); }
    };
    ch.postMessage({ type: "ping" });
    const t = setInterval(() => { ch.postMessage({ type: "ping" }); if (Date.now() - seen > 4000) setTalentOpen(false); }, 2000);
    return () => { clearInterval(t); ch.close(); };
  }, []);
  useEffect(() => { channel.current?.postMessage(snapshot.current); }, [source, pos, settings, offScript]);

  // A clock for the timers and the off-script check (talking, but the place hasn't moved for a while).
  const micRef = useRef(mic);
  micRef.current = mic;
  useEffect(() => {
    const t = setInterval(() => {
      const n = performance.now();
      const m = micRef.current;
      setNow(n);
      const talking = n - lastHeard.current < 1200 || (m.live && n - m.loudAt() < 800);
      const running = !!(stopRef.current || simRef.current);
      setOffScript(running && talking && n - lastMove.current > HOLD_AFTER_MS && committed.current < mlRef.current.length);
    }, 250);
    return () => clearInterval(t);
  }, []);

  // Move the place (a match-list index); the page shows the matching script word. Reading forward (`read`) fires the
  // [[effects]] on the words just passed; a jump (a click, the arrow keys, finding a lost reader) doesn't: effects
  // before the new place count as done, and the ones after it can fire again.
  const moveTo = useCallback((next, read = false) => {
    if (next !== committed.current) { lastMove.current = performance.now(); sinceMove.current = 0; }
    const { list } = parsedRef.current;
    const from = toScript(mlRef.current, committed.current, list.length);
    const to = toScript(mlRef.current, next, list.length);
    committed.current = next;
    if (read && to > from) {
      for (let i = from; i < to; i++) if (list[i]?.cues && !firedCues.current.has(i)) { firedCues.current.add(i); list[i].cues.forEach((c) => fx.fire(c, `said “${list[i].text.replace(/[^\p{L}\p{N}'-]+/gu, "")}”`)); }
    } else if (!read) {
      firedCues.current = new Set(list.filter((w) => w.cues && w.index < to).map((w) => w.index));
    }
    setPos(to);
  }, [fx]);

  const onResult = useCallback((r) => {
    const m = mlRef.current;
    setHeard(r.text);
    lastHeard.current = performance.now();
    const key = `${r.session}:${r.index}`;
    if (!bases.current.has(key)) bases.current.set(key, committed.current);
    const h = prepareHeard(words(r.text), m);
    // Count the new words in this phrase (the recognizer resends the whole phrase as it grows).
    const before = seenLen.current.get(key) || 0;
    if (h.length > before) { sinceMove.current += h.length - before; seenLen.current.set(key, h.length); }
    const { pos: next } = followSpeech(m, bases.current.get(key), h);
    if (next > committed.current) moveTo(next, true); // forward as you read
    else if (sinceMove.current >= LOST_AFTER_WORDS) {
      // Lost (or it jumped ahead by mistake): look for the last few words anywhere in the script, backward too.
      const at = resync(m, committed.current, h);
      if (at >= 0 && at !== committed.current) {
        const list = parsedRef.current.list;
        const where = list[toScript(m, at - 1, list.length)]?.text || "";
        setFound(`${at < committed.current ? "Went back" : "Jumped ahead"} to find you at “…${where}”`);
        bases.current = new Map([[key, at]]);
        seenLen.current = new Map([[key, h.length]]);
        moveTo(at);
      }
    }
    // For the operator: which heard words are in the script near the place (green) and which aren't (grey).
    const near = new Set(m.slice(Math.max(0, committed.current - 40), committed.current + 40).map((e) => e.norm));
    setHeardWords(words(r.text).slice(-24).map((w) => ({ w, ok: near.has(canon(w.replace(/'/g, ""))) })));
  }, [moveTo]);

  // Jump by hand (click a word, arrow keys), in script words: the follower starts over from there.
  const jump = useCallback((index) => {
    bases.current = new Map();
    seenLen.current = new Map();
    setFound("");
    const total = parsedRef.current.list.length;
    moveTo(toMatch(mlRef.current, Math.max(0, Math.min(total, index))));
  }, [moveTo]);

  const scriptPos = () => toScript(mlRef.current, committed.current, parsedRef.current.list.length);
  const begin = () => { if (!startedAt) { setStartedAt(performance.now()); startWord.current = scriptPos(); } lastMove.current = performance.now(); };

  const chooseEngine = (patch) => {
    const next = { engine, lang, ...patch };
    setEngine(next.engine); setLang(next.lang);
    try { localStorage.setItem(ENGINE_STORE, JSON.stringify(next)); } catch {}
  };

  const start = async () => {
    setError(""); bases.current = new Map(); seenLen.current = new Map(); begin();
    if (engine === "webspeech") {
      setState("starting");
      stopRef.current = await startWebSpeech(mic, { lang, onResult, onState: setState, onError: (e) => setError(e.message) });
      return;
    }
    // OpenAI: more accurate, and it's told the script, so it expects these words. Uses the OPENAI_API_KEY (charges apply).
    try {
      setState("connecting");
      const stream = await mic.open();
      const text = parsedRef.current.list.map((w) => w.text).join(" ");
      const keywords = [...new Set(parsedRef.current.list.map((w) => w.text.replace(/[^\p{L}\p{N}'-]+/gu, "")).filter((w) => w.length >= 6 || /\d/.test(w)))].slice(0, 100);
      const live = await startOpenAILive({
        stream, delay: "minimal", keywords,
        prompt: `A presenter reading this script aloud: ${text.slice(0, 900)}`,
        onResult, onState: (s) => setState(s === "closed" || s === "stopped" ? "off" : s), onError: (e) => setError(e.message),
      });
      stopRef.current = () => { live.stop(); mic.close(); };
    } catch (e) { setError(e.message); setState("off"); mic.close(); }
  };
  const stop = () => { stopRef.current?.(); stopRef.current = null; setState("off"); };
  const stopSim = () => { clearInterval(simRef.current); simRef.current = null; setSimulating(false); };
  useEffect(() => () => { stopRef.current?.(); clearInterval(simRef.current); }, []);

  // No mic, or a demo: a pretend presenter reads the script, mishears a word now and then, and every so often
  // ad-libs a few words that aren't in the script (the prompter should hold, then pick up again).
  const simulate = () => {
    if (simRef.current) return stopSim();
    begin();
    const { list } = parsedRef.current;
    let k = scriptPos(), said = [], index = 0, adlib = 0;
    const session = `sim-${Date.now()}`;
    const ADLIB = "and honestly folks this is my favorite part of the whole thing".split(" ");
    setSimulating(true);
    simRef.current = setInterval(() => {
      if (adlib > 0) { said.push(ADLIB[ADLIB.length - adlib]); adlib -= 1; onResult({ index, text: said.join(" "), final: adlib === 0, session }); if (!adlib) { said = []; index += 1; } return; }
      const w = list[k];
      if (!w) return stopSim();
      said.push(Math.random() < 0.06 ? `${w.text.slice(0, -1)}e` : w.text);
      k += 1;
      const endOfPhrase = said.length >= 10 || /[.!?,]$/.test(w.text);
      onResult({ index, text: said.join(" "), final: endOfPhrase, session });
      if (endOfPhrase) { said = []; index += 1; if (/[.!?]$/.test(w.text) && Math.random() < 0.25) adlib = ADLIB.length; }
    }, 260);
  };

  // Arrow keys: ↓ / ↑ move a few words; Page Down / Page Up move a paragraph.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, select")) return;
      const { list } = parsedRef.current;
      const p = toScript(mlRef.current, committed.current, list.length);
      const block = list[Math.min(p, list.length - 1)]?.block ?? 0;
      if (e.key === "ArrowDown") jump(p + 5);
      else if (e.key === "ArrowUp") jump(p - 5);
      else if (e.key === "PageDown") { const n = list.find((w) => w.block > block); jump(n ? n.index : list.length); }
      else if (e.key === "PageUp") { const first = list.find((w) => w.block === block)?.index ?? 0; const prev = [...list].reverse().find((w) => w.block < block && w.index < first); jump(p > first ? first : prev ? list.find((w) => w.block === prev.block).index : 0); }
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump]);

  const reset = () => { stopSim(); jump(0); setStartedAt(0); setHeard(""); setHeardWords([]); };
  const save = () => { setSource(draft); setEditing(false); try { localStorage.setItem(SCRIPT_STORE, draft); } catch {} reset(); };
  const backToSample = () => { setSource(sample); try { localStorage.removeItem(SCRIPT_STORE); } catch {} setEditing(false); reset(); };
  const openTalent = () => window.open("/teleprompter/display", "tdm155ai-prompter", "popup,width=1100,height=700");

  // Numbers for the floor manager.
  const total = parsed.list.length;
  const elapsed = startedAt ? now - startedAt : 0;
  const spoken = Math.max(0, pos - startWord.current);
  const wpm = elapsed > 8000 && spoken > 5 ? Math.round(spoken / (elapsed / 60000)) : 0;
  const left = total - pos;
  const remaining = (left / (wpm || 150)) * 60000;
  const block = parsed.list[Math.min(pos, total - 1)]?.block ?? 0;
  const section = [...parsed.blocks.slice(0, block + 1)].reverse().find((b) => b.kind === "heading")?.text || "—";
  const listening = !["off", "stopped", "closed"].includes(state);

  const prompter = (extra = {}) => <Prompter parsed={parsed} pos={pos} settings={settings} onWord={jump} offScript={offScript} {...extra} />;
  const program = (overlay = null) => <Program engine={fx} getAudio={() => mic.stream.current} overlay={overlay} />;

  return (
    <>
      <div className="ctl-panel">
          <div className="ctl-row">
            {!listening
              ? <button className="ctl-btn primary" onClick={start} disabled={engine === "webspeech" && !supported}>🎙 Start listening</button>
              : <button className="ctl-btn on" onClick={stop}>Stop listening ({state})</button>}
            <select className="ctl-select" value={engine} onChange={(e) => chooseEngine({ engine: e.target.value })} disabled={listening} title="Which speech recognizer listens">
              <option value="webspeech">Chrome speech (free)</option>
              <option value="openai">OpenAI (more accurate, uses API credits)</option>
            </select>
            {engine === "webspeech" && (
              <select className="ctl-select" value={lang} onChange={(e) => chooseEngine({ lang: e.target.value })} disabled={listening} title="The accent or language the recognizer expects">
                {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            )}
            <button className={simulating ? "ctl-btn on" : "ctl-btn"} onClick={simulate}>{simulating ? "Stop the demo reader" : "No mic? Demo reader"}</button>
            <button className="ctl-btn" onClick={reset}>Back to the top</button>
            <button className="ctl-btn" onClick={openTalent}>Open talent window</button>
            <span className={talentOpen ? "ctl-status ok" : "ctl-status"}>{talentOpen ? "● talent window open" : "○ no talent window"}</span>
          </div>
          {!supported && <p className="ctl-note" style={{ color: "var(--error)" }}>This browser has no speech recognition: use Chrome. The demo reader and the arrow keys still work.</p>}
          <div style={{ marginTop: 10 }}><MicPicker mic={mic} disabled={listening} webSpeech /></div>
          {error && <p className="ctl-note" style={{ color: "var(--error)" }}>{error}</p>}
          <p className="ctl-note pr-heard">
            Heard: {heardWords.length ? heardWords.map((h, i) => <span key={i} className={h.ok ? "is-ok" : "is-miss"}>{h.w} </span>) : (heard || "…")}
          </p>
          <p className="ctl-note">Green words matched the script near your place; grey ones didn't. Lots of grey while you read means the recognizer is mishearing you: pick your accent, move the mic closer, or try OpenAI.</p>
          {found && <p className="ctl-note recovery">↷ {found}</p>}
      </div>

      {/* The studio: the words and the camera, arranged so you can see both. */}
      <div className="pr-studio-bar">
        <button className={programOn ? "ctl-btn on" : "ctl-btn primary"} onClick={() => setProgramOn((v) => !v)}>{programOn ? "Turn off the camera" : "📹 Turn on the camera + effects"}</button>
        {programOn && (
          <span className="pr-layouts" role="group" aria-label="Layout">
            {[["side", "◧ Side by side"], ["stack", "⬒ Stacked"], ["overlay", "▣ Words over the video"]].map(([key, name]) => (
              <button key={key} className={layout === key ? "ctl-btn on" : "ctl-btn"} onClick={() => chooseLayout(key)}>{name}</button>
            ))}
          </span>
        )}
        <span className="ctl-note">Click any word to jump there. <code>↓</code>/<code>↑</code> move 5 words, <code>Page Down</code>/<code>Page Up</code> a paragraph.</span>
      </div>
      {!programOn && <div className="pr-preview">{prompter()}</div>}
      {programOn && layout === "side" && (
        <div className="pr-studio pr-studio-side">
          <div className="pr-preview">{prompter()}</div>
          <div className="ctl-panel">{program()}</div>
        </div>
      )}
      {programOn && layout === "stack" && (
        <div className="pr-studio pr-studio-stack">
          <div className="pr-preview">{prompter()}</div>
          <div className="ctl-panel">{program()}</div>
        </div>
      )}
      {programOn && layout === "overlay" && (
        <div className="pr-studio pr-studio-overlay">
          <div className="ctl-panel">{program(<div className="pg-overlay">{prompter({ overlay: true })}</div>)}</div>
          <p className="ctl-note">The words over the video are only on this screen (and in Full screen), never in the recording.</p>
        </div>
      )}
      {programOn && <p className="ctl-note">Effects fire when you say a word marked with <code>[[effect]]</code> (the small purple tags in the words), when you make a hand gesture, or from the buttons. Record saves the picture, the effects, and the mic. For a stream, capture the picture (Full screen) in OBS.</p>}

      <div className="pr-layout">
      <div className="pr-main">

        <div className="ctl-panel">
          <div className="ctl-row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Script</h2>
            {!editing && <button className="ctl-btn" onClick={() => { setDraft(source); setEditing(true); }}>Paste or edit the script</button>}
          </div>
          {editing ? (
            <>
              <p className="ctl-note"><code># Heading</code> starts a section. <code>[directions]</code> or <code>(directions)</code> are shown but never expected to be spoken. A blank line starts a new paragraph. <code>word [[confetti]]</code> fires an effect when you say that word; effects: confetti, hearts, sparkles, stars, thumbs, <code>lower:Name|Title</code>, <code>title:Words</code>, zoom, wide, shake, flash, <code>tint:warm</code> (cool, mono, vintage, none), rain, snow, clear.</p>
              <textarea className="ctl-textarea pr-editor" value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} />
              <div className="ctl-row"><button className="ctl-btn primary" onClick={save}>Use this script</button><button className="ctl-btn" onClick={() => setEditing(false)}>Cancel</button><button className="ctl-btn" onClick={backToSample}>Back to the sample</button></div>
            </>
          ) : <p className="ctl-note">{total} spoken words in {parsed.blocks.filter((b) => b.kind === "heading").length} sections. The script is saved in this browser.</p>}
        </div>
      </div>

      <aside className="pr-side">
        <div className="ctl-panel">
          <h2>Floor</h2>
          <dl className="pr-stats">
            <div><dt>Section</dt><dd>{section}</dd></div>
            <div><dt>Status</dt><dd className={offScript ? "is-warn" : ""}>{offScript ? "Off script: holding" : listening || simulating ? "Following" : "Idle"}</dd></div>
            <div><dt>Elapsed</dt><dd>{clock(elapsed)}</dd></div>
            <div><dt>Left (est.)</dt><dd>{clock(remaining)}</dd></div>
            <div><dt>Pace</dt><dd>{wpm ? `${wpm} wpm` : "—"}</dd></div>
            <div><dt>Progress</dt><dd>{Math.round((pos / Math.max(1, total)) * 100)}%</dd></div>
          </dl>
        </div>
        <div className="ctl-panel">
          <h2>Effects fired</h2>
          <ul className="ctl-log">
            {fxLog.map((e) => <li key={e.key}>{e.t} {e.emoji} <b>{e.label}</b>{e.arg ? ` (${e.arg})` : ""} · {e.source}</li>)}
            {!fxLog.length && <li>None yet. Read past a word with a tag, or make a gesture.</li>}
          </ul>
        </div>
        <div className="ctl-panel">
          <h2>Look</h2>
          <label className="pr-slider">Text size <input type="range" min="28" max="120" value={settings.size} onChange={(e) => change({ size: Number(e.target.value) })} /> <span>{settings.size}px</span></label>
          <label className="pr-slider">Line width <input type="range" min="40" max="100" value={settings.width} onChange={(e) => change({ width: Number(e.target.value) })} /> <span>{settings.width}%</span></label>
          <label className="pr-slider" title="Speech recognition runs about a second behind your voice; scrolling a few words ahead makes up for it">Scroll ahead <input type="range" min="0" max="8" step="1" value={settings.lead} onChange={(e) => change({ lead: Number(e.target.value) })} /> <span>{settings.lead} words</span></label>
          <label className="pr-slider">Reading line <input type="range" min="0.15" max="0.6" step="0.01" value={settings.line} onChange={(e) => change({ line: Number(e.target.value) })} /> <span>{Math.round(settings.line * 100)}% down</span></label>
          <div className="ctl-row" style={{ marginTop: 8 }}>
            <label className="ctl-note ctl-row"><input type="checkbox" checked={settings.mirrorX} onChange={(e) => change({ mirrorX: e.target.checked })} /> Mirror (glass rig)</label>
            <label className="ctl-note ctl-row"><input type="checkbox" checked={settings.mirrorY} onChange={(e) => change({ mirrorY: e.target.checked })} /> Flip upside down</label>
          </div>
          <div className="ctl-row" style={{ marginTop: 8 }}>
            {[["white", "White on black"], ["yellow", "Yellow on black"], ["light", "Black on white"]].map(([key, name]) => (
              <button key={key} className={settings.theme === key ? "ctl-btn on" : "ctl-btn"} onClick={() => change({ theme: key })}>{name}</button>
            ))}
          </div>
          <p className="ctl-note">The talent window uses these settings too. Put it on the screen in front of the presenter (or under the glass) and press <code>F</code> there for full screen.</p>
        </div>
      </aside>
      </div>
    </>
  );
}
