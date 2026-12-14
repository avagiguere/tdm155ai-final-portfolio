"use client";

// /trumpet: play a trumpet with two hands in the air. The PITCH hand (left of the screen) is the lips: its height
// picks the note from the trumpet's natural notes, and a fist stops the sound. The VALVE hand (right of the screen)
// is the three valves: curl the index, middle, and ring fingers to press valves 1, 2, 3. The rules are in
// lib/trumpet/trumpet.js; the sound is lib/trumpet/synth.js. Without a camera: hold Space to blow, ↑/↓ for the
// note, and hold 1, 2, 3 for the valves.

import { useEffect, useMemo, useRef, useState } from "react";
import { useCamera } from "../cv/useCamera.js";
import { useDetector } from "../cv/useDetector.js";
import { clear, HAND_CONNECTIONS, label, skeleton, view } from "../cv/draw.js";
import { Status } from "../cv/ui.jsx";
import { assignHands, blowing, FINGERS, fingeringChart, frequency, noteNames, palm, partialFromY, PARTIALS, PITCH_BOTTOM, PITCH_TOP, readValves } from "./trumpet.js";
import { createTrumpet } from "./synth.js";

const NONE = [false, false, false];
const sameValves = (a, b) => a.every((v, i) => v === b[i]);

function Valves({ valves, size = 44 }) {
  return (
    <span className="tp-valves" style={{ "--size": `${size}px` }}>
      {valves.map((down, i) => <span key={i} className={down ? "tp-valve is-down" : "tp-valve"}>{i + 1}</span>)}
    </span>
  );
}

export default function HandTrumpet() {
  const camera = useCamera({ storageKey: "cv-camera-trumpet" });
  const canvasRef = useRef(null);
  const hornRef = useRef(null);
  const [on, setOn] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [smooth, setSmooth] = useState(false);
  const [swap, setSwap] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [view_, setView] = useState({ hz: 0, partial: 0, valves: NONE, blow: false, pitchSeen: false, valveSeen: false });
  const chart = useMemo(() => fingeringChart(), []);
  const cam = useRef({ partial: null, valves: NONE, blow: false, pitchSeen: false, valveSeen: false });
  const keys = useRef({ partial: 0, valves: [false, false, false], blow: false });
  const opts = useRef({ smooth, swap });
  opts.current = { smooth, swap };
  const shown = useRef("");

  // Combine the camera and the keyboard, and play.
  const apply = () => {
    const c = cam.current, k = keys.current;
    const valves = (c.valveSeen ? c.valves : NONE).map((v, i) => v || k.valves[i]);
    const partial = c.pitchSeen ? c.partial : k.partial;
    const blow = (c.pitchSeen && c.blow) || k.blow;
    const hz = frequency(partial, valves);
    const horn = hornRef.current;
    if (horn) blow ? horn.play(hz) : horn.stop();
    const state = { hz, partial, valves, blow, pitchSeen: c.pitchSeen, valveSeen: c.valveSeen };
    const key = `${Math.round(hz * 10)}|${valves}|${blow}|${c.pitchSeen}|${c.valveSeen}`;
    if (key !== shown.current) { shown.current = key; setView(state); } // only re-render when something changed
    return state;
  };

  const { state, fps } = useDetector(camera.videoRef, "hand", (result, video) => {
    const ctx = clear(canvasRef.current, video);
    const hands = (result.landmarks || []).map((p) => view(p, mirror));
    const { pitch, valve } = assignHands(hands, { swap: opts.current.swap });
    cam.current = {
      pitchSeen: !!pitch,
      valveSeen: !!valve,
      partial: pitch ? partialFromY(palm(pitch).y, { smooth: opts.current.smooth }) : null,
      blow: pitch ? blowing(pitch) : false,
      valves: valve ? readValves(valve) : NONE,
    };
    const s = apply();
    if (ctx) draw(ctx, { pitch, valve, s, swap: opts.current.swap });
  });

  // The picture: the note ladder on the pitch side, valve lights on the fingertips.
  function draw(ctx, { pitch, valve, s, swap: swapped }) {
    const { width: W, height: H } = ctx.canvas;
    const pitchLeft = !swapped;
    const x0 = pitchLeft ? 0 : W / 2;
    ctx.fillStyle = "rgba(255,255,255,.04)";
    ctx.fillRect(x0, 0, W / 2, H);
    ctx.strokeStyle = "rgba(236,236,230,.35)"; ctx.setLineDash([12, 10]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
    const n = PARTIALS.length;
    for (let i = 0; i < n; i++) {
      const y = (PITCH_BOTTOM - (i / (n - 1)) * (PITCH_BOTTOM - PITCH_TOP)) * H;
      const active = Math.round(s.partial) === i && s.pitchSeen;
      ctx.strokeStyle = active ? "#ffd166" : "rgba(236,236,230,.25)";
      ctx.lineWidth = active ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(x0 + 10, y); ctx.lineTo(x0 + W / 2 - 10, y); ctx.stroke();
      label(ctx, noteNames(frequency(i, s.valves)).written, x0 + 16, y - 8, { size: 24, color: active ? "#ffd166" : "#ecece6" });
    }
    label(ctx, "PITCH: height · fist = stop", x0 + 16, H - 18, { size: 20 });
    label(ctx, "VALVES: curl index, middle, ring", (pitchLeft ? W / 2 : 0) + 16, H - 18, { size: 20 });
    if (pitch) {
      skeleton(ctx, pitch, HAND_CONNECTIONS, { color: s.blow ? "#ffd166" : "#888" });
      const p = palm(pitch);
      label(ctx, s.blow ? `♪ ${noteNames(s.hz).written}` : "✊ silent", p.x * W + 24, p.y * H, { size: 34, color: s.blow ? "#ffd166" : "#bbb" });
    }
    if (valve) {
      skeleton(ctx, valve, HAND_CONNECTIONS, { color: "#7fb3ff" });
      FINGERS.forEach((f, i) => {
        const tip = valve[f.tip];
        ctx.fillStyle = s.valves[i] ? "#7fc787" : "rgba(0,0,0,.5)";
        ctx.strokeStyle = "#ecece6"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(tip.x * W, tip.y * H, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        label(ctx, String(i + 1), tip.x * W - 8, tip.y * H + 9, { size: 24 });
      });
    }
  }

  // Keyboard: hold Space to blow, ↑/↓ change the note, hold 1/2/3 for the valves.
  useEffect(() => {
    const handle = (down) => (e) => {
      if (e.target.closest?.("input, select, textarea")) return;
      const k = keys.current;
      if (e.code === "Space") { e.preventDefault(); k.blow = down; }
      else if (["Digit1", "Digit2", "Digit3"].includes(e.code)) k.valves[Number(e.code.slice(-1)) - 1] = down;
      else if (down && e.code === "ArrowUp") { e.preventDefault(); k.partial = Math.min(PARTIALS.length - 1, k.partial + 1); }
      else if (down && e.code === "ArrowDown") { e.preventDefault(); k.partial = Math.max(0, k.partial - 1); }
      else return;
      apply();
    };
    const kd = handle(true), ku = handle(false);
    const blur = () => { keys.current.blow = false; keys.current.valves = [false, false, false]; apply(); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", blur); };
  });

  useEffect(() => () => hornRef.current?.close(), []);
  useEffect(() => { hornRef.current?.setVolume(volume); }, [volume]);

  const turnOn = async () => {
    if (!hornRef.current) hornRef.current = createTrumpet();
    await hornRef.current.resume();
    hornRef.current.setVolume(volume);
    setOn(true);
  };

  const names = noteNames(view_.hz || frequency(0, NONE));
  const currentWritten = view_.blow ? names.written : null;

  return (
    <div className="tp">
      <div className="tp-bar">
        <button type="button" className={on ? "tp-btn is-on" : "tp-btn primary"} onClick={turnOn}>{on ? "🎺 Sound on" : "🎺 Turn on the trumpet"}</button>
        <label>Camera{" "}
          <select value={camera.cameraId} onChange={(e) => camera.chooseCamera(e.target.value)}>
            {camera.cameras.length === 0 && <option value="">(none yet)</option>}
            {camera.cameras.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
          </select>
        </label>
        <label className="tp-check"><input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> Mirror</label>
        <label className="tp-check" title="Slide between notes instead of snapping to them"><input type="checkbox" checked={smooth} onChange={(e) => setSmooth(e.target.checked)} /> Slide</label>
        <label className="tp-check" title="Pitch with the right hand, valves with the left"><input type="checkbox" checked={swap} onChange={(e) => setSwap(e.target.checked)} /> Swap hands</label>
        <label className="tp-check">Volume <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></label>
      </div>
      <Status items={[camera.status, state, fps ? { tone: "muted", text: `${fps} fps` } : null]} />

      <div className="cv-grid">
        <div className={`cv-stagebox ${mirror ? "is-mirrored" : ""}`}>
          <video ref={camera.attach} autoPlay playsInline muted />
          <canvas ref={canvasRef} />
          {!on && <button type="button" className="tp-overlay" onClick={turnOn}>Click to turn on the sound</button>}
        </div>

        <aside className="cv-side">
          <div className={view_.blow ? "tp-note is-playing" : "tp-note"}>
            <span className="tp-note-name">{view_.blow ? names.written : "—"}</span>
            <span className="tp-note-sub">{view_.blow ? `sounds ${names.concert} · ${Math.round(view_.hz)} Hz${smooth && names.cents ? ` · ${names.cents > 0 ? "+" : ""}${names.cents}¢` : ""}` : "not blowing"}</span>
            <Valves valves={view_.valves} />
            <span className="tp-note-sub">
              {view_.pitchSeen ? "pitch hand ✓" : "pitch hand: not seen"} · {view_.valveSeen ? "valve hand ✓" : "valve hand: not seen"}
            </span>
          </div>
          <div>
            <p className="eyebrow">Fingering chart (written notes)</p>
            <ol className="tp-chart">
              {chart.map((c) => (
                <li key={c.written} className={c.written === currentWritten ? "is-now" : ""}>
                  <b>{c.written}</b><Valves valves={c.valves} size={18} /><small>hand at line {c.partial + 1}</small>
                </li>
              ))}
            </ol>
          </div>
          <p className="cv-muted">No camera? Hold <code>Space</code> to blow, <code>↑</code>/<code>↓</code> to change the note, and hold <code>1</code> <code>2</code> <code>3</code> for the valves.</p>
        </aside>
      </div>
    </div>
  );
}
