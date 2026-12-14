// THE FILE TO CHANGE for on-screen effects at /teleprompter: what each [[effect]] in a script does to the camera
// picture, and which hand gestures fire which effect. Drawn on a canvas over the live camera, so a recording (or a
// window capture in OBS) includes them.
//
// In a script, write the effect right after a word: "welcome [[lower:Dana Lee|Host]] to the show".

export const EFFECTS = {
  confetti: { label: "Confetti", emoji: "🎉", how: "colored paper falls from the top" },
  hearts: { label: "Hearts", emoji: "❤️", how: "hearts float up" },
  sparkles: { label: "Sparkles", emoji: "✨", how: "sparkles float up" },
  stars: { label: "Stars", emoji: "⭐", how: "stars float up" },
  thumbs: { label: "Thumbs up", emoji: "👍", how: "thumbs float up" },
  lower: { label: "Lower third", emoji: "🏷", how: "a name strip at the bottom: [[lower:Name|Title]]", arg: "Your Name|Host" },
  title: { label: "Title card", emoji: "🅣", how: "big centered words: [[title:Your words]]", arg: "Live" },
  zoom: { label: "Zoom in", emoji: "🔍", how: "punch in on the speaker; [[wide]] goes back" },
  wide: { label: "Zoom out", emoji: "🖼", how: "back to the full picture" },
  shake: { label: "Shake", emoji: "💥", how: "a quick camera shake" },
  flash: { label: "Flash", emoji: "⚡", how: "a white flash" },
  tint: { label: "Color", emoji: "🎨", how: "[[tint:warm]], cool, mono, vintage, or none", arg: "warm" },
  rain: { label: "Rain", emoji: "🌧", how: "rain until [[clear]]" },
  snow: { label: "Snow", emoji: "❄️", how: "snow until [[clear]]" },
  clear: { label: "Clear", emoji: "🧹", how: "remove color, zoom, rain, snow, and strips" },
};

// MediaPipe's gesture recognizer names → the effect each one fires. (Open_Palm and Closed_Fist are left out: hands
// make them all the time while talking.) Gestures: Thumb_Up, Thumb_Down, Victory, Pointing_Up, ILoveYou.
export const GESTURES = {
  Thumb_Up: "thumbs",
  Victory: "confetti",
  ILoveYou: "hearts",
  Pointing_Up: "sparkles",
  Thumb_Down: "rain",
};

const TINTS = {
  warm: { wash: "rgba(255, 150, 60, .22)" },
  cool: { wash: "rgba(70, 140, 255, .22)" },
  mono: { filter: "grayscale(1) contrast(1.1)" },
  vintage: { filter: "sepia(.55) contrast(1.08) saturate(.85)", vignette: true },
  none: {},
};

// "lower:Dana Lee|Host" → { name: "lower", arg: "Dana Lee|Host" }
export function parseCue(text) {
  const [name, ...rest] = String(text).split(":");
  return { name: name.trim().toLowerCase(), arg: rest.join(":").trim() };
}

const CONFETTI_COLORS = ["#ff6b57", "#ffd166", "#7fc787", "#7fb3ff", "#c88bff", "#4fd1c5"];

// The effects engine. fire() starts an effect; videoTransform() says how to draw the camera this frame (zoom,
// shake, color filter); drawOverlay() draws everything on top. Times are performance.now() milliseconds.
export function createEffects() {
  let particles = [];
  let strips = []; // lower thirds and titles: { kind, text, sub, at }
  let tint = "none";
  let weather = null; // "rain" | "snow"
  let zoom = 1, zoomTarget = 1;
  let shakeUntil = 0, flashAt = -1e9;
  const listeners = new Set();

  const burst = (emoji, n = 26) => {
    const now = performance.now();
    for (let i = 0; i < n; i++) particles.push({ kind: "emoji", emoji, x: 0.1 + Math.random() * 0.8, y: 1.05 + Math.random() * 0.15, vx: (Math.random() - 0.5) * 0.08, vy: -(0.25 + Math.random() * 0.3), size: 0.04 + Math.random() * 0.04, born: now + Math.random() * 600, life: 2600 + Math.random() * 900 });
  };
  const confetti = () => {
    const now = performance.now();
    for (let i = 0; i < 140; i++) particles.push({ kind: "paper", color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], x: Math.random(), y: -0.05 - Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.06, vy: 0.18 + Math.random() * 0.2, spin: Math.random() * 6, rot: Math.random() * 6, size: 0.008 + Math.random() * 0.01, born: now, life: 4200 });
  };

  function fire(cueText, source = "script") {
    const { name, arg } = parseCue(cueText);
    const now = performance.now();
    switch (name) {
      case "confetti": confetti(); break;
      case "hearts": case "sparkles": case "stars": case "thumbs": burst(EFFECTS[name].emoji); break;
      case "lower": { const [text, sub] = (arg || EFFECTS.lower.arg).split("|"); strips = strips.filter((s) => s.kind !== "lower"); strips.push({ kind: "lower", text: text.trim(), sub: (sub || "").trim(), at: now, life: 7000 }); break; }
      case "title": strips = strips.filter((s) => s.kind !== "title"); strips.push({ kind: "title", text: arg || EFFECTS.title.arg, at: now, life: 3200 }); break;
      case "zoom": zoomTarget = Number(arg) || 1.35; break;
      case "wide": zoomTarget = 1; break;
      case "shake": shakeUntil = now + 650; break;
      case "flash": flashAt = now; break;
      case "tint": tint = TINTS[arg] ? arg : "warm"; break;
      case "rain": case "snow": weather = name; break;
      case "clear": tint = "none"; weather = null; zoomTarget = 1; strips = []; particles = []; break;
      default: return false; // unknown name: nothing happens
    }
    listeners.forEach((fn) => fn({ name, arg, source, label: EFFECTS[name]?.label || name, emoji: EFFECTS[name]?.emoji || "•" }));
    return true;
  }

  // How to draw the camera this frame.
  function videoTransform(now) {
    zoom += (zoomTarget - zoom) * 0.08;
    const shaking = now < shakeUntil;
    const amp = shaking ? 14 * ((shakeUntil - now) / 650) : 0;
    return { scale: zoom, dx: shaking ? (Math.random() - 0.5) * 2 * amp : 0, dy: shaking ? (Math.random() - 0.5) * 2 * amp : 0, filter: TINTS[tint].filter || "none" };
  }

  // Everything on top of the camera.
  function drawOverlay(ctx, W, H, now, dt) {
    const t = TINTS[tint];
    if (t.wash) { ctx.save(); ctx.globalCompositeOperation = "soft-light"; ctx.fillStyle = t.wash.replace(/[\d.]+\)$/, "0.55)"); ctx.fillRect(0, 0, W, H); ctx.restore(); ctx.fillStyle = t.wash; ctx.fillRect(0, 0, W, H); }
    if (t.vignette) { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

    // Weather: new drops every frame, until cleared.
    if (weather === "rain") for (let i = 0; i < 6; i++) particles.push({ kind: "rain", x: Math.random() * 1.1, y: -0.05, vx: -0.12, vy: 1.4 + Math.random() * 0.4, born: now, life: 1200 });
    if (weather === "snow" && Math.random() < 0.6) particles.push({ kind: "snow", x: Math.random(), y: -0.03, vx: (Math.random() - 0.5) * 0.03, vy: 0.06 + Math.random() * 0.05, size: 2 + Math.random() * 4, born: now, life: 16000 });

    const s = dt / 1000;
    particles = particles.filter((p) => now - p.born < p.life && p.y < 1.25);
    for (const p of particles) {
      if (now < p.born) continue;
      p.x += p.vx * s; p.y += p.vy * s;
      const age = (now - p.born) / p.life;
      if (p.kind === "emoji") {
        p.vx += Math.sin((now - p.born) / 300 + p.x * 10) * 0.002;
        ctx.globalAlpha = age > 0.7 ? (1 - age) / 0.3 : 1;
        ctx.font = `${Math.round(p.size * H)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(p.emoji, p.x * W, p.y * H);
      } else if (p.kind === "paper") {
        p.rot += p.spin * s;
        ctx.globalAlpha = age > 0.85 ? (1 - age) / 0.15 : 1;
        ctx.save(); ctx.translate(p.x * W, p.y * H); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.7));
        ctx.fillStyle = p.color; ctx.fillRect(-p.size * W, -p.size * W * 0.5, p.size * W * 2, p.size * W);
        ctx.restore();
      } else if (p.kind === "rain") {
        ctx.globalAlpha = 0.55; ctx.strokeStyle = "#cfe3ff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x * W, p.y * H); ctx.lineTo((p.x - p.vx * 0.03) * W, (p.y - 0.04) * H); ctx.stroke();
      } else if (p.kind === "snow") {
        ctx.globalAlpha = 0.85; ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";

    // Lower third and title card.
    strips = strips.filter((st) => now - st.at < st.life);
    for (const st of strips) {
      const age = now - st.at;
      const inT = Math.min(1, age / 450), outT = Math.min(1, (st.life - age) / 450);
      const ease = (x) => 1 - (1 - x) ** 3;
      if (st.kind === "lower") {
        const k = ease(Math.min(inT, outT));
        const h = H * 0.13, y = H * 0.76, x = W * 0.05 - (1 - k) * W * 0.5;
        ctx.font = `800 ${Math.round(h * 0.42)}px Inter, system-ui, sans-serif`;
        const w = Math.max(ctx.measureText(st.text).width, (ctx.font = `500 ${Math.round(h * 0.26)}px Inter, system-ui, sans-serif`, ctx.measureText(st.sub).width)) + h * 0.9;
        ctx.globalAlpha = k;
        ctx.fillStyle = "#ff6b57"; ctx.fillRect(x, y, h * 0.12, h);
        ctx.fillStyle = "rgba(10,12,14,.82)"; ctx.fillRect(x + h * 0.12, y, w, h);
        ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.round(h * 0.42)}px Inter, system-ui, sans-serif`; ctx.fillText(st.text, x + h * 0.42, y + h * (st.sub ? 0.5 : 0.65));
        if (st.sub) { ctx.fillStyle = "#ffd166"; ctx.font = `600 ${Math.round(h * 0.26)}px Inter, system-ui, sans-serif`; ctx.fillText(st.sub.toUpperCase(), x + h * 0.42, y + h * 0.82); }
      } else {
        const k = Math.min(inT, outT);
        ctx.globalAlpha = k;
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, H * 0.36, W, H * 0.28);
        ctx.fillStyle = "#fff"; ctx.textAlign = "center";
        ctx.font = `800 ${Math.round(H * 0.12 * (0.9 + 0.1 * ease(inT)))}px Inter, system-ui, sans-serif`;
        ctx.fillText(st.text, W / 2, H * 0.54);
        ctx.textAlign = "left";
      }
      ctx.globalAlpha = 1;
    }

    const f = (now - flashAt) / 450;
    if (f < 1) { ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - f)})`; ctx.fillRect(0, 0, W, H); }
  }

  return {
    fire, videoTransform, drawOverlay,
    onFire: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
