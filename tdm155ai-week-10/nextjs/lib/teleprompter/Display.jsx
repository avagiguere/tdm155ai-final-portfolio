"use client";

// /teleprompter/display: the talent window. Shows whatever the operator page (/teleprompter) sends, full screen.
// Same browser, same computer (a BroadcastChannel). F toggles full screen.

import { useEffect, useMemo, useRef, useState } from "react";
import Prompter, { CHANNEL } from "./Prompter.jsx";
import { parsePrompt } from "./script.js";

export default function Display() {
  const [state, setState] = useState(null);
  const rootRef = useRef(null);
  const parsed = useMemo(() => parsePrompt(state?.source || ""), [state?.source]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return undefined;
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === "state") setState(e.data);
      if (e.data?.type === "ping") ch.postMessage({ type: "here" });
    };
    ch.postMessage({ type: "hello" });
    return () => ch.close();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "f" && e.key !== "F") return;
      if (document.fullscreenElement) document.exitFullscreen(); else rootRef.current?.requestFullscreen?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div ref={rootRef} className="pr-display" onDoubleClick={() => rootRef.current?.requestFullscreen?.()}>
      {state
        ? <Prompter parsed={parsed} pos={state.pos} settings={state.settings} offScript={state.offScript} full />
        : <p className="pr-waiting">Waiting for the operator page… Open <b>/teleprompter</b> in another tab of this browser.<br />Press F (or double-click) for full screen.</p>}
    </div>
  );
}
