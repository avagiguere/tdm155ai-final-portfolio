"use client";

// The program picture on the operator page: the camera with on-screen effects drawn over it. Effects come from cue words
// in the script (fired by the Teleprompter as the reader reaches them), from hand gestures the camera sees
// (MediaPipe's gesture recognizer; the map is GESTURES in ./effects.js), or from the buttons. Everything is drawn on
// one canvas, so Record saves the camera, the effects, and the mic together, and a window capture in OBS sees it all.

import { useEffect, useRef, useState } from "react";
import { useCamera } from "../cv/useCamera.js";
import { useDetector } from "../cv/useDetector.js";
import { EFFECTS, GESTURES } from "./effects.js";

const W = 1280, H = 720;
const HOLD_MS = 250; // a gesture must be held this long
const COOLDOWN_MS = 2500; // and won't fire again for this long

function pickType() {
  for (const t of ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]) if (window.MediaRecorder?.isTypeSupported?.(t)) return t;
  return "";
}

// `overlay`: something to show over the picture on this screen only (the prompter's words), not in the recording.
export default function Program({ engine, getAudio, overlay = null }) {
  const camera = useCamera({ storageKey: "cv-camera-prompter" });
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const [mirror, setMirror] = useState(true);
  const [gesturesOn, setGesturesOn] = useState(true);
  const [seen, setSeen] = useState("");
  const [recording, setRecording] = useState(false);
  const [download, setDownload] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [lowerText, setLowerText] = useState(EFFECTS.lower.arg);
  const mirrorRef = useRef(mirror);
  mirrorRef.current = mirror;
  const held = useRef(new Map()); // gesture → since when
  const lastFired = useRef(new Map());
  const recRef = useRef(null);

  // Draw: the camera (with zoom, shake, color), then the effects.
  useEffect(() => {
    let raf = 0, last = performance.now();
    const ctx = canvasRef.current.getContext("2d");
    const frame = (now) => {
      const dt = Math.min(100, now - last); last = now;
      const v = camera.videoRef.current;
      const t = engine.videoTransform(now);
      ctx.save();
      ctx.fillStyle = "#0b0c10"; ctx.fillRect(0, 0, W, H);
      if (v && v.readyState >= 2 && v.videoWidth) {
        const cover = Math.max(W / v.videoWidth, H / v.videoHeight) * t.scale;
        const vw = v.videoWidth * cover, vh = v.videoHeight * cover;
        ctx.filter = t.filter;
        ctx.translate(W / 2 + t.dx, H / 2 + t.dy);
        if (mirrorRef.current) ctx.scale(-1, 1);
        ctx.drawImage(v, -vw / 2, -vh / 2, vw, vh);
      } else {
        const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1d1b4b"); g.addColorStop(1, "#0f3b3a");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.font = "600 28px Inter, system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("No camera picture (effects still work)", W / 2, H / 2);
      }
      ctx.restore();
      engine.drawOverlay(ctx, W, H, now, dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [engine, camera.videoRef]);

  // Gestures: a hand shape held for a moment fires its effect.
  const { state: tracking } = useDetector(camera.videoRef, gesturesOn ? "gesture" : null, (result) => {
    const now = performance.now();
    const showing = new Set();
    for (const cats of result.gestures || []) {
      const top = cats?.[0];
      if (top && top.score > 0.65 && GESTURES[top.categoryName]) showing.add(top.categoryName);
    }
    for (const g of [...held.current.keys()]) if (!showing.has(g)) held.current.delete(g);
    for (const g of showing) {
      if (!held.current.has(g)) held.current.set(g, now);
      if (now - held.current.get(g) >= HOLD_MS && now - (lastFired.current.get(g) || -1e9) >= COOLDOWN_MS) {
        lastFired.current.set(g, now);
        engine.fire(GESTURES[g], `gesture ${g.replace("_", " ").toLowerCase()}`);
      }
    }
    const label = [...showing].map((g) => g.replace("_", " ")).join(", ");
    setSeen((s) => (s === label ? s : label));
  });

  // Record the program (picture + effects) with the mic, to a file you can download.
  const startRecording = () => {
    const tracks = [...canvasRef.current.captureStream(30).getVideoTracks()];
    const audio = getAudio?.()?.getAudioTracks?.()[0];
    if (audio) tracks.push(audio);
    const type = pickType();
    const rec = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type } : undefined);
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
      if (!blob.size) { setDownload({ empty: true }); return; }
      setDownload((old) => { if (old?.url) URL.revokeObjectURL(old.url); return { url: URL.createObjectURL(blob), name: `program-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${(rec.mimeType || "").includes("mp4") ? "mp4" : "webm"}`, audio: !!audio, mb: blob.size < 1e6 ? `${Math.round(blob.size / 1e3)} KB` : `${(blob.size / 1e6).toFixed(1)} MB` }; });
    };
    rec.start(1000);
    recRef.current = { rec, at: performance.now() };
    setRecording(true);
  };
  const stopRecording = () => { recRef.current?.rec.stop(); recRef.current = null; setRecording(false); };
  useEffect(() => {
    if (!recording) return undefined;
    const t = setInterval(() => setElapsed(performance.now() - (recRef.current?.at || performance.now())), 500);
    return () => clearInterval(t);
  }, [recording]);
  useEffect(() => () => recRef.current?.rec.stop(), []);

  const fullScreen = () => boxRef.current?.requestFullscreen?.();
  const secs = Math.floor(elapsed / 1000);

  return (
    <div className="pg">
      <div className="ctl-row">
        <label className="ctl-note">Camera{" "}
          <select className="ctl-select" value={camera.cameraId} onChange={(e) => camera.chooseCamera(e.target.value)}>
            {camera.cameras.length === 0 && <option value="">(none yet)</option>}
            {camera.cameras.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
          </select>
        </label>
        <label className="ctl-note ctl-row"><input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> Mirror</label>
        <label className="ctl-note ctl-row"><input type="checkbox" checked={gesturesOn} onChange={(e) => setGesturesOn(e.target.checked)} /> Gestures fire effects</label>
        <button className="ctl-btn" onClick={fullScreen}>Full screen</button>
        {!recording
          ? <button className="ctl-btn danger" onClick={startRecording}>● Record</button>
          : <button className="ctl-btn on" onClick={stopRecording}>■ Stop recording ({Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")})</button>}
      </div>
      <p className="ctl-note">{camera.status.text}{gesturesOn && tracking.text ? ` · ${tracking.text}` : ""}{seen ? ` · seeing: ${seen}` : ""}</p>
      <div ref={boxRef} className="pg-box">
        <canvas ref={canvasRef} width={W} height={H} />
        {overlay}
      </div>
      <video ref={camera.attach} autoPlay playsInline muted className="pg-video" />
      {download?.empty && <p className="ctl-note" style={{ color: "var(--error)" }}>That recording came out empty (the video encoder can take a moment to start the first time). Record again, for a few seconds or more.</p>}
      {download && !download.empty && (
        <p className="ctl-note">Recording ready ({download.mb}{download.audio ? ", with the mic" : ", no sound: start listening first to include the mic"}): <a href={download.url} download={download.name}>download {download.name}</a></p>
      )}

      <div className="pg-buttons">
        {Object.entries(EFFECTS).map(([name, e]) => (
          <button key={name} className="ctl-btn" title={e.how} onClick={() => engine.fire(name === "lower" ? `lower:${lowerText}` : name === "tint" ? "tint:warm" : name, "button")}>{e.emoji} {e.label}</button>
        ))}
      </div>
      <label className="ctl-note ctl-row">Lower-third text <input className="ctl-input" value={lowerText} onChange={(e) => setLowerText(e.target.value)} placeholder="Name|Title" /></label>
      <p className="ctl-note">Gestures: {Object.entries(GESTURES).map(([g, fx]) => `${g.replace("_", " ")} → ${EFFECTS[fx]?.label}`).join(" · ")}. Hold the gesture still for a moment.</p>
    </div>
  );
}
