"use client";

// The prompter itself: the script in big type, scrolled so the reader's place sits on the reading line. Used twice:
// as the preview on the operator page (/teleprompter) and full screen in the talent window (/teleprompter/display).

import { useEffect, useRef } from "react";

export const DEFAULT_SETTINGS = { size: 56, width: 80, line: 0.35, lead: 3, mirrorX: false, mirrorY: false, theme: "white" };
export const CHANNEL = "tdm155ai-prompter";

// full: the talent window (actual text size). overlay: see-through, over the camera picture.
export default function Prompter({ parsed, pos, settings, onWord, full = false, offScript = false, overlay = false }) {
  const boxRef = useRef(null);
  const textRef = useRef(null);
  const offset = useRef(0);
  const target = useRef(0);
  const s = { ...DEFAULT_SETTINGS, ...settings };

  // Where to scroll: the line with the next word to read goes on the reading line.
  useEffect(() => {
    const box = boxRef.current, text = textRef.current;
    if (!box || !text) return;
    // Scroll to a few words past the place: recognition lags the voice, so this keeps the line under the reader's eyes.
    const index = Math.min(pos + (pos > 0 ? s.lead : 0), parsed.list.length - 1);
    const el = text.querySelector(`[data-i="${index}"]`);
    if (!el) { target.current = 0; return; }
    // Measured on screen, then undone by the current scroll, so the word's middle lands exactly on the line
    // (mirroring doesn't matter: it flips the box, not the distances).
    const b = box.getBoundingClientRect(), w = el.getBoundingClientRect();
    const flipped = s.mirrorY;
    const middle = flipped ? b.bottom - (w.top + w.height / 2) : w.top + w.height / 2 - b.top;
    target.current = Math.max(0, offset.current + middle - s.line * box.clientHeight);
  }, [pos, parsed, s.line, s.size, s.width, s.mirrorY, s.lead]);

  // Glide there smoothly.
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const d = target.current - offset.current;
      offset.current += Math.abs(d) < 0.5 ? d : d * 0.12;
      if (textRef.current) textRef.current.style.transform = `translateY(${-offset.current}px)`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const flip = `${s.mirrorX ? "scaleX(-1)" : ""} ${s.mirrorY ? "scaleY(-1)" : ""}`.trim() || "none";

  return (
    <div ref={boxRef} className={`pr-box pr-${s.theme}${full ? " pr-full" : ""}${overlay ? " pr-overlay" : ""}`} style={{ transform: overlay ? "none" : flip }}>
      <div className="pr-readline" style={{ top: `${s.line * 100}%` }}><span>▶</span>{offScript && <em>holding · off script</em>}</div>
      <div ref={textRef} className="pr-text" style={{ fontSize: full ? `${s.size}px` : overlay ? `${s.size * 0.45}px` : `${s.size * 0.5}px`, width: `${s.width}%` }}>
        {parsed.blocks.map((b, bi) => b.kind === "heading"
          ? <h3 key={bi} className="pr-heading">{b.text}</h3>
          : b.kind === "direction" ? <p key={bi} className="pr-direction"><span className="pr-note">{b.text}</span></p>
          : (
            <p key={bi}>
              {b.parts.map((part, k) => part.kind === "note"
                ? <span key={k} className="pr-note">{part.text} </span>
                : <span key={k} data-i={part.index} onClick={onWord ? () => onWord(part.index) : undefined} className={part.index < pos ? "pr-word is-read" : part.index === pos ? "pr-word is-here" : "pr-word"}>{part.text}{part.cues?.map((c) => <sup key={c} className="pr-cue">{c.split(":")[0]}</sup>)} </span>)}
            </p>
          ))}
        <p className="pr-end">— end —</p>
      </div>
    </div>
  );
}
