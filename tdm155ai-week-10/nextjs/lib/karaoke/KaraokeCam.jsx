"use client";

// The camera for /karaoke: MediaPipe Pose on one dancer, the skeleton drawn over the video (green while they're
// doing the move the song asks for), and every move it sees handed to onPose(names) each frame.

import { useRef, useState } from "react";
import { useCamera } from "../cv/useCamera.js";
import { useDetector } from "../cv/useDetector.js";
import { clear, POSE_CONNECTIONS, skeleton, view } from "../cv/draw.js";
import { CameraBar, Status } from "../cv/ui.jsx";
import { detectMoves } from "./moves.js";

export default function KaraokeCam({ onPose, target }) {
  const camera = useCamera({ storageKey: "cv-camera-karaoke" });
  const canvasRef = useRef(null);
  const [mirror, setMirror] = useState(true);

  const { state, fps } = useDetector(camera.videoRef, "pose", (result, video) => {
    const raw = result.landmarks?.[0];
    const moves = raw ? detectMoves(raw) : [];
    onPose(moves, !!raw);
    const ctx = clear(canvasRef.current, video);
    if (!ctx || !raw) return;
    const hot = target && moves.includes(target);
    skeleton(ctx, view(raw, mirror), POSE_CONNECTIONS, { color: hot ? "#7fc787" : "#ff6b57", width: hot ? 8 : 5, radius: 6 });
  });

  return (
    <div className="kara-cam">
      <CameraBar camera={camera} mirror={mirror} setMirror={setMirror} />
      <Status items={[camera.status, state, fps ? { tone: "muted", text: `${fps} fps` } : null]} />
      <div className={`cv-stagebox ${mirror ? "is-mirrored" : ""}`}>
        <video ref={camera.attach} autoPlay playsInline muted />
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
