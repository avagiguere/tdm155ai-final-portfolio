/* =====================================================================
   Mini-games for "My Life, Mapped".
   Each game belongs to a place on the map (by its stop id) and opens
   from a "Play" button on that place's card. Everything is drawn on one
   canvas, 720 × 420 logical pixels, and works with keys, mouse or touch.
   ===================================================================== */
(() => {
  const W = 720, H = 420;
  const GAMES = {};
  window.MINIGAMES = GAMES;

  /* ---------- shared drawing helpers ---------- */
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const label = (c, text, x, y, { size = 16, weight = 700, color = "#1d1d1f", align = "center", font = "Inter, system-ui, sans-serif" } = {}) => {
    c.font = `${weight} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(text, x, y);
  };
  const banner = (c, big, small) => {
    c.fillStyle = "rgba(20,20,24,.62)"; c.fillRect(0, 0, W, H);
    label(c, big, W / 2, H / 2 - 18, { size: 40, weight: 800, color: "#fff", font: "Fraunces, Georgia, serif" });
    if (small) label(c, small, W / 2, H / 2 + 26, { size: 16, weight: 600, color: "#ffe27a" });
  };
  const button = (c, b, text, on = false) => {
    rr(c, b.x, b.y, b.w, b.h, 12); c.fillStyle = on ? "#1d1d1f" : b.color || "#fff"; c.fill();
    c.lineWidth = 2; c.strokeStyle = on ? "#1d1d1f" : "rgba(0,0,0,.18)"; c.stroke();
    label(c, text, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: b.size || 16, color: on ? "#fff" : b.ink || "#1d1d1f" });
  };
  const hit = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* =====================================================================
     A. Yawgoo Valley: slalom
     ===================================================================== */
  GAMES.yawgoo = {
    title: "Yawgoo Slalom", tagline: "Ski the gates as fast as you can.",
    how: "Steer with ← → (or A / D), or hold the mouse or your finger to the side you want to turn. Go between each pair of flags. A missed gate adds 2 seconds; a tree costs you a tumble.",
    best: "low", unit: "s",
    make(api) {
      const GATES = 18, GAP = 280, START = 420;
      const gates = [], trees = [];
      let gx = W / 2;
      for (let i = 0; i < GATES; i++) {
        gx = clamp(gx + rand(-210, 210), 150, W - 150);
        gates.push({ x: gx, y: START + i * GAP, w: 116, c: i % 2 ? "#2557a7" : "#d62839", done: null });
      }
      const END = START + GATES * GAP + 120;
      for (let y = 80; y < END + 400; y += rand(36, 70)) {
        trees.push({ x: rand(12, 70), y, s: rand(.8, 1.25) }, { x: rand(W - 70, W - 12), y: y + rand(0, 30), s: rand(.8, 1.25) });
      }
      for (let i = 0; i < 26; i++) { // a few in the run, kept clear of the gates
        const y = rand(START - 120, END - 80), near = gates.find((g) => Math.abs(g.y - y) < 90);
        const x = rand(110, W - 110);
        if (!near || Math.abs(near.x - x) > 120) trees.push({ x, y, s: rand(.75, 1.1), hit: false });
      }
      const s = { x: W / 2, y: 60, a: 0, v: 0, t: 0, crash: 0, missed: 0, made: 0, trail: [], go: -1.4, done: false, msg: null, msgT: 0 };
      const camY = () => s.y - 130;
      return {
        update(dt) {
          if (s.done) return;
          if (s.go < 0) { s.go += dt; return; }
          s.t += dt;
          if (s.msgT > 0) s.msgT -= dt;
          if (s.crash > 0) { s.crash -= dt; s.v *= Math.pow(.05, dt); }
          else {
            let turn = 0;
            if (api.keys.has("left")) turn -= 1;
            if (api.keys.has("right")) turn += 1;
            if (api.pointer.down) turn = clamp((api.pointer.x - s.x) / 90, -1, 1);
            s.a = clamp(s.a + turn * 2.8 * dt, -1.25, 1.25);
            if (!turn) s.a *= Math.pow(.6, dt);
            s.v += (310 * Math.cos(s.a) - 1 * s.v) * dt;
            s.v = Math.max(s.v, 60);
          }
          const py = s.y;
          s.x += Math.sin(s.a) * s.v * dt; s.y += Math.cos(s.a) * s.v * dt;
          if (s.x < 24 || s.x > W - 24) { s.x = clamp(s.x, 24, W - 24); s.a *= -.4; s.v *= .7; }
          for (const g of gates) if (g.done === null && py < g.y && s.y >= g.y) {
            g.done = Math.abs(s.x - g.x) < g.w / 2;
            if (g.done) s.made++; else { s.missed++; s.msg = "Missed gate +2 s"; s.msgT = 1.1; }
          }
          for (const tr of trees) if (!tr.hit && Math.hypot(tr.x - s.x, tr.y - 6 - s.y) < 17 * tr.s) {
            tr.hit = true; s.crash = .9; s.msg = "Tumble!"; s.msgT = 1;
          }
          s.trail.push([s.x, s.y, s.a]); if (s.trail.length > 140) s.trail.shift();
          api.score(`Time ${s.t.toFixed(1)} s · Gates ${s.made}/${GATES}${s.missed ? ` · Missed ${s.missed}` : ""}`);
          if (s.y > END) { s.done = true; const total = s.t + 2 * s.missed; api.end(total, `${total.toFixed(2)} s`, `${s.made} of ${GATES} gates · ${s.t.toFixed(2)} s on the clock${s.missed ? ` + ${2 * s.missed} s for misses` : ""}`); }
        },
        draw(c) {
          const cy = camY();
          const g0 = c.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, "#f4f9ff"); g0.addColorStop(1, "#e3eef9"); c.fillStyle = g0; c.fillRect(0, 0, W, H);
          c.fillStyle = "rgba(120,150,190,.18)"; // snow texture that scrolls with the hill
          for (let i = 0; i < 60; i++) { const yy = ((i * 97 - cy * 1) % H + H) % H, xx = (i * 151) % W; c.fillRect(xx, yy, 14, 2); }
          c.strokeStyle = "rgba(110,140,180,.35)"; c.lineWidth = 2;
          for (const off of [-5, 5]) { c.beginPath(); s.trail.forEach(([x, y, a], i) => { const X = x + Math.cos(a) * off, Y = y - cy - Math.sin(a) * off; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); }
          const FIN = START + GATES * GAP + 120;
          if (FIN - cy < H + 40) { // finish banner
            const y = FIN - cy;
            for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? "#1d1d1f" : "#fff"; c.fillRect(120 + i * 20, y - 8, 20, 8); c.fillStyle = i % 2 ? "#fff" : "#1d1d1f"; c.fillRect(120 + i * 20, y, 20, 8); }
            label(c, "FINISH", W / 2, y - 26, { size: 22, weight: 800, font: "Fraunces, Georgia, serif" });
          }
          for (const g of gates) {
            const y = g.y - cy; if (y < -40 || y > H + 40) continue;
            for (const side of [-1, 1]) {
              const x = g.x + side * g.w / 2;
              c.strokeStyle = "#444"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 34); c.stroke();
              c.fillStyle = g.done === false ? "#999" : g.c; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x - side * 22, y - 27); c.lineTo(x, y - 20); c.fill();
            }
            if (g.done) { c.fillStyle = "rgba(46,160,90,.9)"; label(c, "✓", g.x, y - 22, { size: 18, color: "#2a9d5c" }); }
          }
          const drawTree = (t) => {
            const x = t.x, y = t.y - cy, k = t.s; if (y < -60 || y > H + 20) return;
            c.fillStyle = "rgba(0,0,0,.08)"; c.beginPath(); c.ellipse(x + 6, y + 2, 16 * k, 5 * k, 0, 0, 7); c.fill();
            c.fillStyle = "#7a5233"; c.fillRect(x - 3 * k, y - 8 * k, 6 * k, 10 * k);
            for (let i = 0; i < 3; i++) { c.fillStyle = ["#1f6b45", "#26804f", "#2f935c"][i]; c.beginPath(); c.moveTo(x, y - (46 - i * 6) * k); c.lineTo(x - (20 - i * 4) * k, y - (8 + i * 12) * k); c.lineTo(x + (20 - i * 4) * k, y - (8 + i * 12) * k); c.fill(); }
            c.fillStyle = "#fff"; c.beginPath(); c.moveTo(x, y - 46 * k); c.lineTo(x - 7 * k, y - 36 * k); c.lineTo(x + 7 * k, y - 36 * k); c.fill();
          };
          const ahead = trees.filter((t) => t.y < s.y), behind = trees.filter((t) => t.y >= s.y);
          ahead.forEach(drawTree);
          // the skier
          c.save(); c.translate(s.x, s.y - cy); c.rotate(-s.a + (s.crash > 0 ? s.crash * 9 : 0));
          c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(4, 4, 12, 6, 0, 0, 7); c.fill();
          c.strokeStyle = "#1d1d1f"; c.lineWidth = 3; c.lineCap = "round";
          for (const dx of [-5, 5]) { c.beginPath(); c.moveTo(dx, -14); c.lineTo(dx, 18); c.stroke(); }
          c.fillStyle = "#a51c30"; rr(c, -8, -9, 16, 16, 6); c.fill();
          c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(0, -12, 6, 0, 7); c.fill();
          c.strokeStyle = "#555"; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -2); c.lineTo(-14, 12); c.moveTo(9, -2); c.lineTo(14, 12); c.stroke();
          c.restore();
          behind.forEach(drawTree);
          if (s.msgT > 0 && s.msg) label(c, s.msg, W / 2, 48, { size: 22, weight: 800, color: s.msg.startsWith("Tumble") ? "#d62839" : "#2557a7" });
          if (s.go < 0) banner(c, s.go < -.5 ? "Ready…" : "Go!", "Yawgoo Valley · Exeter, RI");
        },
      };
    },
  };

  /* =====================================================================
     B. Mignone Field: conversion kicks
     ===================================================================== */
  GAMES.mignone = {
    title: "Conversion Kicks", tagline: "Ten kicks at the posts. Mind the wind.",
    how: "Press Space (or click) once to lock your aim as the arrow sweeps, then again to set the power. The ball has to go between the posts and over the crossbar. Each conversion is 2 points.",
    best: "high", unit: "pts",
    make(api) {
      const KICKS = 10, F = 560, HOR = 150;
      const s = { n: 0, pts: 0, phase: "aim", t: 0, theta: 0, power: 0, ball: null, msg: "", msgT: 0, results: [] };
      let spot;
      const newKick = () => {
        const d = rand(18, 34), ox = (s.n < 2 ? rand(-6, 6) : rand(-24, 24));
        spot = { d, ox, wind: +rand(-2.2, 2.2).toFixed(1), th0: Math.atan2(-ox, d) };
        s.phase = "aim"; s.t = 0; s.ball = null; s.msg = ""; s.good = false;
      };
      newKick();
      const cam = () => ({ x: spot.ox * .85, z: -7, h: 1.9 });
      const P = (X, Z, Hh) => { const k = cam(), dz = Math.max(.5, Z - k.z); return [W / 2 + (X - k.x) * F / dz, HOR - (Hh - k.h) * F / dz, F / dz]; };
      const act = () => {
        if (s.phase === "aim") { s.phase = "power"; s.t = 0; }
        else if (s.phase === "power") {
          const v = 17 + 13 * s.power, e = .62; s.theta += (Math.random() - .5) * .16 * Math.pow(s.power, 4); // overhit it and it can slice
          s.ball = { x: spot.ox, z: 0, h: .3, vx: v * Math.cos(e) * Math.sin(s.theta), vz: v * Math.cos(e) * Math.cos(s.theta), vh: v * Math.sin(e), spin: 0 };
          s.phase = "flight";
        } else if (s.phase === "result" && s.t > .5) { if (s.n >= KICKS) return; newKick(); }
      };
      api.onAction = act;
      return {
        update(dt) {
          s.t += dt;
          if (s.phase === "aim") s.theta = spot.th0 + .32 * Math.sin(s.t * 1.5);
          if (s.phase === "power") s.power = (1 - Math.cos(s.t * 4)) / 2;
          if (s.phase === "flight") {
            const b = s.ball, pz = b.z;
            b.vx += spot.wind * dt; b.vh -= 9.8 * dt;
            b.x += b.vx * dt; b.z += b.vz * dt; b.h += b.vh * dt; b.spin += dt * 12;
            if (pz < spot.d && b.z >= spot.d) { // crossing the try line
              const good = Math.abs(b.x) < 2.8 && b.h > 3;
              s.msg = good ? "Conversion! +2" : Math.abs(b.x) >= 2.8 ? (b.x < 0 ? "Wide left" : "Wide right") : "Under the bar";
              s.good = good;
            }
            if (b.h <= 0 || b.z > spot.d + 25) {
              if (!s.msg) s.msg = "Short!";
              if (s.good) s.pts += 2;
              s.results.push(!!s.good); s.n++; s.phase = "result"; s.t = 0; s.msgT = 1.6;
              if (s.n >= KICKS) s.endIn = 1.2;
            }
          }
          if (s.phase === "result" && s.t > 1.6 && s.n < KICKS) newKick();
          if (s.endIn > 0 && (s.endIn -= dt) <= 0) api.end(s.pts, `${s.pts} pts`, `${s.pts / 2} of ${KICKS} conversions`);
          api.score(`Kick ${Math.min(s.n + 1, KICKS)}/${KICKS} · ${s.pts} pts · Wind ${spot.wind > 0 ? "→" : spot.wind < 0 ? "←" : ""} ${Math.abs(spot.wind)}`);
        },
        draw(c) {
          const sky = c.createLinearGradient(0, 0, 0, HOR); sky.addColorStop(0, "#9fd0f5"); sky.addColorStop(1, "#dff1ff"); c.fillStyle = sky; c.fillRect(0, 0, W, HOR + 1);
          c.fillStyle = "#c9d6c0"; c.fillRect(0, HOR - 14, W, 14); // the stands, far away
          for (let i = 0; i < 40; i++) { c.fillStyle = ["#a51c30", "#fff", "#1d1d1f", "#e7b9c1"][i % 4]; c.fillRect(i * 18 + 2, HOR - 12, 10, 4); }
          for (let z = -7; z < 80; z += 5) { // grass stripes in perspective
            const [, y1] = P(0, z, 0), [, y2] = P(0, z + 5, 0);
            c.fillStyle = Math.floor((z + 7) / 5) % 2 ? "#4f9a4a" : "#5aa755"; c.fillRect(0, y2, W, y1 - y2 + 1);
          }
          c.fillStyle = "#5aa755"; c.fillRect(0, HOR, W, 2);
          const line = (Z) => { const [xa, ya] = P(-40, Z, 0), [xb, yb] = P(40, Z, 0); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = Math.max(1, 3 * F / (Z + 7) / 60); c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); };
          line(spot.d); line(spot.d - 22);
          // posts
          const post = (X) => { const [x0, y0, k] = P(X, spot.d, 0), [, y1] = P(X, spot.d, 12); c.strokeStyle = "#fff"; c.lineWidth = Math.max(2, .25 * k); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.stroke(); c.fillStyle = "#a51c30"; c.fillRect(x0 - .25 * k, y0 - 2 * k, .5 * k, 1.6 * k); };
          post(-2.8); post(2.8);
          const [xa, ya, ka] = P(-2.8, spot.d, 3), [xb, yb] = P(2.8, spot.d, 3);
          c.strokeStyle = "#fff"; c.lineWidth = Math.max(2, .25 * ka); c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke();
          // the ball
          const b = s.ball || { x: spot.ox, z: 0, h: .3, spin: 0 };
          const [bx, by, bk] = P(b.x, b.z, b.h), [sx, sy] = P(b.x, b.z, 0);
          c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(sx, sy, .25 * bk, .08 * bk, 0, 0, 7); c.fill();
          c.save(); c.translate(bx, by); c.rotate(b.spin); c.fillStyle = "#f4efe6"; c.strokeStyle = "#7a2030"; c.lineWidth = Math.max(1, .03 * bk);
          c.beginPath(); c.ellipse(0, 0, .18 * bk, .28 * bk, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-.12 * bk, 0); c.lineTo(.12 * bk, 0); c.stroke(); c.restore();
          if (s.phase === "aim" || s.phase === "power") { // aim line
            c.setLineDash([8, 8]); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.beginPath();
            const [ax, ay] = P(spot.ox, 0, .3), [tx, ty] = P(spot.ox + Math.tan(s.theta) * 14, 14, .3); c.moveTo(ax, ay); c.lineTo(tx, ty); c.stroke(); c.setLineDash([]);
          }
          // power meter
          rr(c, 24, 250, 26, 140, 13); c.fillStyle = "rgba(0,0,0,.35)"; c.fill();
          const pw = s.phase === "power" || s.phase === "flight" || s.phase === "result" ? s.power : 0;
          const grd = c.createLinearGradient(0, 390, 0, 250); grd.addColorStop(0, "#ffd23f"); grd.addColorStop(1, "#d62839");
          rr(c, 28, 386 - 132 * pw, 18, 132 * pw, 9); c.fillStyle = grd; c.fill();
          label(c, "POWER", 37, 238, { size: 10, color: "#fff" });
          // wind flag
          rr(c, W - 132, 14, 116, 40, 10); c.fillStyle = "rgba(255,255,255,.85)"; c.fill();
          label(c, `Wind ${spot.wind > 0 ? "→" : spot.wind < 0 ? "←" : "·"} ${Math.abs(spot.wind)}`, W - 74, 34, { size: 15 });
          label(c, `${Math.round(spot.d)} m out`, 74, 34, { size: 15, color: "#fff" });
          // kick record
          for (let i = 0; i < KICKS; i++) { c.beginPath(); c.arc(W / 2 - 99 + i * 22, 24, 7, 0, 7); c.fillStyle = i < s.results.length ? (s.results[i] ? "#2a9d5c" : "#d62839") : "rgba(255,255,255,.6)"; c.fill(); }
          if (s.phase === "aim") label(c, "Space / click: lock aim", W / 2, H - 22, { size: 15, color: "#fff" });
          if (s.phase === "power") label(c, "Space / click: kick!", W / 2, H - 22, { size: 15, color: "#fff" });
          if (s.msg && (s.phase === "result" || (s.phase === "flight" && s.ball && s.ball.z > spot.d - 1))) label(c, s.msg, W / 2, 80, { size: 30, weight: 800, color: s.good ? "#ffd23f" : "#fff", font: "Fraunces, Georgia, serif" });
        },
      };
    },
  };

  /* =====================================================================
     C. Del's Lemonade: the summer rush
     ===================================================================== */
  GAMES.dels = {
    title: "Del's Rush", tagline: "A summer shift at the window. Get the orders right.",
    how: "Each customer wants a flavor and a size. Pick the flavor (keys 1–4) and the size (S, M, L), and the cup goes to the first customer who ordered it. Fast service earns bigger tips. The shift lasts 60 seconds.",
    best: "high", unit: "$",
    make(api) {
      const FL = [["Lemon", "#ffd23f"], ["Watermelon", "#ff6b81"], ["Cherry", "#d62839"], ["Blueberry", "#6c63d9"]];
      const SZ = ["S", "M", "L"];
      const flavorBtns = FL.map((f, i) => ({ x: 30 + i * 140, y: 330, w: 128, h: 64, color: f[1], ink: i === 0 ? "#1d1d1f" : "#fff" }));
      const sizes = SZ.map((z, i) => ({ x: 600, y: 256 + i * 54, w: 96, h: 46, z }));
      const s = { t: 60, cash: 0, served: 0, wrong: 0, q: [], spawn: .4, fl: -1, sz: -1, pop: [], go: -1.2, done: false };
      const faces = ["#f2c6a0", "#d9a57c", "#a8724f", "#7a4b2e", "#f0d5b8"], shirts = ["#2557a7", "#2a9d5c", "#e76f51", "#8d5cc6", "#1d1d1f", "#f4a261"];
      const addCustomer = () => {
        if (s.q.length >= 4) return;
        s.q.push({ fl: Math.floor(rand(0, 4)), sz: Math.floor(rand(0, 3)), p: 1, life: rand(9, 13), face: faces[Math.floor(rand(0, faces.length))], shirt: shirts[Math.floor(rand(0, shirts.length))], x: W + 60 });
      };
      const tryServe = () => {
        if (s.fl < 0 || s.sz < 0) return;
        const i = s.q.findIndex((c) => c.fl === s.fl && c.sz === s.sz);
        if (i >= 0) {
          const c = s.q[i], tip = 2 + s.sz + Math.round(3 * c.p);
          s.cash += tip; s.served++; s.pop.push({ x: 236 + i * 128, y: 120, txt: `+$${tip}`, t: 1, good: true }); s.q.splice(i, 1);
        } else { s.wrong++; s.cash = Math.max(0, s.cash - 1); s.pop.push({ x: 360, y: 210, txt: "Nobody ordered that! −$1", t: 1.2, good: false }); }
        s.fl = -1; s.sz = -1;
      };
      api.onKey = (k) => {
        if (s.done || s.go < 0) return;
        if ("1234".includes(k)) { s.fl = +k - 1; tryServe(); }
        const zi = { s: 0, m: 1, l: 2 }[k.toLowerCase()]; if (zi !== undefined) { s.sz = zi; tryServe(); }
      };
      api.onTap = (p) => {
        if (s.done || s.go < 0) return;
        flavorBtns.forEach((b, i) => { if (hit(b, p)) { s.fl = i; tryServe(); } });
        sizes.forEach((b, i) => { if (hit(b, p)) { s.sz = i; tryServe(); } });
      };
      return {
        update(dt) {
          if (s.done) return;
          if (s.go < 0) { s.go += dt; return; }
          s.t -= dt; s.spawn -= dt;
          if (s.spawn <= 0) { addCustomer(); s.spawn = rand(1.6, 3.2) * (s.t > 30 ? 1 : .75); }
          s.q.forEach((c, i) => { c.p -= dt / c.life; c.x += (236 + i * 128 - c.x) * Math.min(1, dt * 6); });
          const left = s.q.filter((c) => c.p <= 0).length;
          if (left) { s.q = s.q.filter((c) => c.p > 0); s.pop.push({ x: 360, y: 210, txt: left > 1 ? "Customers gave up!" : "A customer gave up", t: 1.1, good: false }); }
          s.pop.forEach((p) => { p.t -= dt; p.y -= 30 * dt; }); s.pop = s.pop.filter((p) => p.t > 0);
          api.score(`$${s.cash} in tips · Served ${s.served} · ${Math.max(0, Math.ceil(s.t))} s left`);
          if (s.t <= 0) { s.done = true; api.end(s.cash, `$${s.cash}`, `${s.served} served${s.wrong ? `, ${s.wrong} mix-up${s.wrong > 1 ? "s" : ""}` : ""}`); }
        },
        draw(c) {
          c.fillStyle = "#fff6d6"; c.fillRect(0, 0, W, H);
          for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#ffd23f" : "#fff"; c.beginPath(); c.moveTo(i * 48, 0); c.lineTo(i * 48 + 48, 0); c.lineTo(i * 48 + 48, 34); c.arc(i * 48 + 24, 34, 24, 0, Math.PI); c.fill(); }
          label(c, "Del's", 70, 62, { size: 30, weight: 800, color: "#2a7d3f", font: "Fraunces, Georgia, serif" });
          label(c, "FROZEN LEMONADE", 70, 86, { size: 10, color: "#2a7d3f" });
          rr(c, 0, 210, W, 20, 0); c.fillStyle = "#2a7d3f"; c.fill(); // the counter
          s.q.forEach((cu, i) => {
            const x = cu.x, y = 170;
            c.fillStyle = cu.shirt; rr(c, x - 30, y - 6, 60, 46, 18); c.fill();
            c.fillStyle = cu.face; c.beginPath(); c.arc(x, y - 30, 22, 0, 7); c.fill();
            c.fillStyle = "#1d1d1f"; c.beginPath(); c.arc(x - 7, y - 33, 2.5, 0, 7); c.arc(x + 7, y - 33, 2.5, 0, 7); c.fill();
            c.strokeStyle = "#1d1d1f"; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 27, 8, cu.p > .4 ? .2 : 3.4, cu.p > .4 ? 2.9 : 6); c.stroke();
            // order bubble
            rr(c, x - 52, y - 128, 104, 64, 14); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "rgba(0,0,0,.15)"; c.stroke();
            const cupH = [26, 32, 38][cu.sz];
            c.fillStyle = FL[cu.fl][1]; c.beginPath(); c.moveTo(x - 30, y - 118 + 38 - cupH); c.lineTo(x - 12, y - 118 + 38 - cupH); c.lineTo(x - 15, y - 78); c.lineTo(x - 27, y - 78); c.fill();
            label(c, SZ[cu.sz], x + 16, y - 106, { size: 20, weight: 800 });
            label(c, FL[cu.fl][0], x + 16, y - 82, { size: 11, weight: 600, color: "#555" });
            rr(c, x - 40, y + 46, 80, 7, 4); c.fillStyle = "#e5e1d6"; c.fill();
            rr(c, x - 40, y + 46, 80 * Math.max(0, cu.p), 7, 4); c.fillStyle = cu.p > .4 ? "#2a9d5c" : "#d62839"; c.fill();
          });
          label(c, "Flavor (1–4)", 30, 312, { size: 12, align: "left", color: "#6b6b70" });
          flavorBtns.forEach((b, i) => button(c, Object.assign(b, { size: 15 }), `${i + 1} · ${FL[i][0]}`, s.fl === i));
          label(c, "Size (S / M / L)", 600, 244, { size: 12, align: "left", color: "#6b6b70" });
          sizes.forEach((b, i) => button(c, b, ["Small", "Medium", "Large"][i], s.sz === i));
          s.pop.forEach((p) => label(c, p.txt, p.x, p.y, { size: p.good ? 22 : 18, weight: 800, color: p.good ? "#2a9d5c" : "#d62839" }));
          if (s.go < 0) banner(c, "Shift starts!", "Del's Lemonade · West Warwick & Coventry");
        },
      };
    },
  };

  /* =====================================================================
     D. Mallinckrodt: titration
     ===================================================================== */
  GAMES.mallinckrodt = {
    title: "Hit the Endpoint", tagline: "A titration. Stop at the first lasting pink.",
    how: "Work out the equivalence volume from the numbers on screen. Hold Space (or the Pour button) to run NaOH from the burette, tap D (or Drop) for one 0.05 mL drop, and press Enter (or Done) when the flask turns faint pink. Three flasks, up to 100 points each.",
    best: "high", unit: "pts",
    make(api) {
      const s = { round: 0, pts: 0, V: 0, pouring: false, flash: 0, drops: [], phase: "go", t: 0, last: null };
      let prob;
      const newRound = () => {
        const Va = [20, 25, 10][s.round % 3], Ca = +rand(.075, .16).toFixed(3), Cb = .1;
        prob = { Va, Ca, Cb, Veq: Va * Ca / Cb }; s.V = 0; s.phase = "go"; s.t = 0;
      };
      newRound();
      const B = { pour: { x: 470, y: 330, w: 110, h: 54 }, drop: { x: 590, y: 330, w: 110, h: 54 }, done: { x: 470, y: 258, w: 230, h: 54, color: "#2a9d5c", ink: "#fff" } };
      const add = (mL) => { s.V += mL; if (s.V > prob.Veq - 1.6) s.flash = Math.min(1, s.flash + mL * 1.6 + .25); s.drops.push({ y: 60 }); };
      const submit = () => {
        if (s.phase !== "go") return;
        const err = Math.abs(s.V - prob.Veq), score = Math.max(0, Math.round(100 - err * 80));
        s.pts += score; s.last = { err, score, V: s.V, Veq: prob.Veq }; s.phase = "result"; s.t = 0; s.round++;
        if (s.round >= 3) s.endIn = 2;
      };
      api.onKey = (k, down) => {
        if (k === " ") s.pouring = down;
        if (!down) return;
        if (k.toLowerCase() === "d") add(.05);
        if (k === "Enter") submit();
      };
      api.onTap = (p, down) => {
        if (!down) { s.pouring = false; return; }
        if (hit(B.pour, p)) s.pouring = true;
        if (hit(B.drop, p)) add(.05);
        if (hit(B.done, p)) submit();
      };
      return {
        update(dt) {
          s.t += dt;
          if (s.phase === "go" && s.pouring) add(2.2 * dt);
          s.flash = Math.max(0, s.flash - dt * 1.6);
          s.drops.forEach((d) => d.y += 300 * dt); s.drops = s.drops.filter((d) => d.y < 250);
          if (s.phase === "result" && s.t > 2.4 && s.round < 3) newRound();
          if (s.endIn > 0 && (s.endIn -= dt) <= 0) api.end(s.pts, `${s.pts} pts`, "out of 300");
          api.score(`Flask ${Math.min(s.round + 1, 3)}/3 · ${s.pts} pts`);
        },
        draw(c) {
          c.fillStyle = "#f3f6f8"; c.fillRect(0, 0, W, H);
          c.fillStyle = "#e4e9ee"; c.fillRect(0, 360, 440, 60); // bench
          // burette
          const bx = 200, top = 24, len = 220, frac = Math.min(1, s.V / 50);
          rr(c, bx - 12, top, 24, len, 6); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#9aa7b3"; c.lineWidth = 2; c.stroke();
          c.fillStyle = "rgba(170,200,240,.7)"; c.fillRect(bx - 10, top + 2 + len * frac, 20, len * (1 - frac) - 4);
          for (let i = 0; i <= 50; i += 5) { const y = top + len * i / 50; c.fillStyle = "#5b6773"; c.fillRect(bx + 12, y, i % 10 ? 6 : 10, 1.5); if (i % 10 === 0) label(c, String(i), bx + 32, y, { size: 10, weight: 600, color: "#5b6773" }); }
          c.fillStyle = "#9aa7b3"; c.fillRect(bx - 3, top + len, 6, 26); c.fillStyle = "#3a3a3c"; c.fillRect(bx - 14, top + len + 4, 28, 7);
          s.drops.forEach((d) => { c.fillStyle = "rgba(170,200,240,.9)"; c.beginPath(); c.arc(bx, top + len + d.y - 30, 3, 0, 7); c.fill(); });
          // flask
          const over = s.V - prob.Veq;
          let pink = over >= -.02 ? Math.min(1, .25 + Math.max(0, over) * .9) : s.flash * .5;
          const fx = bx, fy = 360;
          c.beginPath(); c.moveTo(fx - 12, fy - 110); c.lineTo(fx - 12, fy - 74); c.lineTo(fx - 62, fy); c.lineTo(fx + 62, fy); c.lineTo(fx + 12, fy - 74); c.lineTo(fx + 12, fy - 110); c.closePath();
          c.fillStyle = "rgba(255,255,255,.7)"; c.fill(); c.strokeStyle = "#9aa7b3"; c.lineWidth = 2; c.stroke();
          c.beginPath(); c.moveTo(fx - 42, fy - 30); c.lineTo(fx - 62, fy); c.lineTo(fx + 62, fy); c.lineTo(fx + 42, fy - 30); c.closePath();
          c.fillStyle = `rgba(${Math.round(255 - 30 * pink)}, ${Math.round(235 - 200 * pink)}, ${Math.round(245 - 60 * pink)}, ${.55 + .4 * pink})`; c.fill();
          // the problem
          label(c, "The problem", 470, 40, { size: 13, align: "left", color: "#6b6b70" });
          label(c, `${prob.Va.toFixed(2)} mL of ${prob.Ca.toFixed(3)} M HCl`, 470, 66, { size: 18, align: "left" });
          label(c, `titrated with ${prob.Cb.toFixed(3)} M NaOH`, 470, 92, { size: 18, align: "left" });
          label(c, "indicator: phenolphthalein", 470, 116, { size: 13, weight: 500, align: "left", color: "#6b6b70" });
          rr(c, 470, 140, 230, 76, 12); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "rgba(0,0,0,.12)"; c.stroke();
          label(c, "Burette reading", 486, 160, { size: 12, align: "left", color: "#6b6b70" });
          label(c, `${s.V.toFixed(2)} mL`, 486, 192, { size: 28, weight: 800, align: "left", font: "Fraunces, Georgia, serif" });
          button(c, B.done, "Done (Enter)"); button(c, B.pour, "Pour (Space)", s.pouring); button(c, B.drop, "Drop (D)");
          if (s.phase === "result" && s.last) {
            const L = s.last; c.fillStyle = "rgba(20,20,24,.72)"; rr(c, 30, 120, 380, 150, 16); c.fill();
            label(c, L.score >= 95 ? "Perfect endpoint!" : L.score >= 75 ? "Nice titration" : L.V > L.Veq ? "Overshot it" : "Stopped early", 220, 160, { size: 26, weight: 800, color: "#ffd23f", font: "Fraunces, Georgia, serif" });
            label(c, `You: ${L.V.toFixed(2)} mL · Equivalence: ${L.Veq.toFixed(2)} mL`, 220, 200, { size: 15, color: "#fff" });
            label(c, `+${L.score} points`, 220, 232, { size: 18, color: "#fff" });
          }
        },
      };
    },
  };

  /* =====================================================================
     E. Medicine: CPR rhythm
     ===================================================================== */
  GAMES.medicine = {
    title: "Keep the Beat", tagline: "Chest compressions at 100–120 a minute.",
    how: "Press Space (or tap the big button) for each compression. Do three sets of 30, and keep your rate in the green zone, 100 to 120 per minute. After each set, give 2 breaths with B (or the Breath button). This is a rhythm game, not CPR training.",
    best: "high", unit: "%",
    make(api) {
      const s = { set: 0, n: 0, good: 0, total: 0, rate: 0, last: 0, now: 0, press: 0, breaths: 0, phase: "push", rates: [], msg: "", msgT: 0 };
      const B = { push: { x: 420, y: 250, w: 270, h: 120, color: "#d62839", ink: "#fff", size: 22 }, breath: { x: 420, y: 186, w: 270, h: 52, color: "#2557a7", ink: "#fff" } };
      const compress = () => {
        if (s.phase !== "push") return;
        s.press = 1;
        if (s.last) {
          const r = 60 / (s.now - s.last); s.rate = s.rate ? s.rate * .4 + r * .6 : r; s.total++; s.rates.push(r);
          if (r >= 100 && r <= 120) s.good++;
        }
        s.last = s.now; s.n++;
        if (s.n >= 30) { s.phase = "breath"; s.breaths = 0; s.msg = "Now 2 breaths"; s.msgT = 1.5; }
      };
      const breath = () => {
        if (s.phase !== "breath") return;
        s.breaths++;
        if (s.breaths >= 2) {
          s.set++; s.n = 0; s.last = 0;
          if (s.set >= 3) { s.phase = "done"; const pct = Math.round(100 * s.good / Math.max(1, s.total)); const avg = s.rates.reduce((a, b) => a + b, 0) / Math.max(1, s.rates.length); api.end(pct, `${pct}%`, `of compressions in the 100–120 zone · average ${Math.round(avg)}/min`); }
          else { s.phase = "push"; s.msg = `Set ${s.set + 1} of 3`; s.msgT = 1.2; }
        }
      };
      api.onKey = (k, down) => { if (!down) return; if (k === " ") compress(); if (k.toLowerCase() === "b") breath(); };
      api.onTap = (p, down) => { if (!down) return; if (hit(B.push, p)) compress(); if (hit(B.breath, p)) breath(); };
      return {
        update(dt) {
          s.now += dt; s.press = Math.max(0, s.press - dt * 6); if (s.msgT > 0) s.msgT -= dt;
          if (s.last && s.now - s.last > 1.2 && s.phase === "push") s.rate *= Math.pow(.5, dt);
          api.score(`Set ${Math.min(s.set + 1, 3)}/3 · ${s.n}/30 · ${s.total ? Math.round(100 * s.good / s.total) : 0}% on the beat`);
        },
        draw(c) {
          c.fillStyle = "#fff5f5"; c.fillRect(0, 0, W, H);
          // heart, pulsing on each press
          const k = 1 + .18 * s.press, hx = 190, hy = 150;
          c.save(); c.translate(hx, hy); c.scale(k * 4, k * 4); c.fillStyle = "#d62839";
          c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-16, -6, -8, -18, 0, -9); c.bezierCurveTo(8, -18, 16, -6, 0, 6); c.fill(); c.restore();
          // the rate gauge
          const gx = 190, gy = 360, R = 120, a0 = Math.PI, toA = (r) => a0 + Math.PI * clamp((r - 60) / 100, 0, 1);
          c.lineWidth = 18; c.lineCap = "butt";
          c.strokeStyle = "#f3c4c4"; c.beginPath(); c.arc(gx, gy, R, a0, 2 * Math.PI); c.stroke();
          c.strokeStyle = "#2a9d5c"; c.beginPath(); c.arc(gx, gy, R, toA(100), toA(120)); c.stroke();
          for (const r of [60, 80, 100, 120, 140, 160]) label(c, String(r), gx + Math.cos(toA(r)) * (R + 24), gy + Math.sin(toA(r)) * (R + 24), { size: 11, weight: 600, color: "#6b6b70" });
          const na = toA(s.rate || 60);
          c.strokeStyle = "#1d1d1f"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(gx + Math.cos(na) * (R - 46), gy + Math.sin(na) * (R - 46)); c.lineTo(gx + Math.cos(na) * (R + 8), gy + Math.sin(na) * (R + 8)); c.stroke();
          label(c, s.rate ? `${Math.round(s.rate)} / min` : "—", gx, gy - 34, { size: 22, weight: 800, font: "Fraunces, Georgia, serif" });
          const zone = !s.rate ? "" : s.rate < 100 ? "Faster!" : s.rate > 120 ? "Slow down" : "Good rhythm";
          label(c, zone, gx, gy - 62, { size: 16, color: zone === "Good rhythm" ? "#2a9d5c" : "#d62839" });
          label(c, `${s.n} / 30`, 555, 60, { size: 40, weight: 800, font: "Fraunces, Georgia, serif" });
          label(c, `compressions · set ${Math.min(s.set + 1, 3)} of 3`, 555, 96, { size: 14, color: "#6b6b70" });
          button(c, B.push, s.phase === "push" ? "PUSH (Space)" : "…", s.press > .5);
          button(c, B.breath, s.phase === "breath" ? `Breath (B) · ${s.breaths}/2` : "Breath (B)");
          if (s.msgT > 0) label(c, s.msg, 555, 140, { size: 20, weight: 800, color: "#2557a7" });
        },
      };
    },
  };

  /* =====================================================================
     The player: a dialog with a canvas, scores and a best score.
     ===================================================================== */
  const css = document.createElement("style");
  css.textContent = `
#game .sheet { width: min(800px, calc(100vw - 16px)); }
#game header { background: linear-gradient(135deg, #ffd23f, #ff9f43); color: #1d1d1f; }
#game header .close { background: rgba(0,0,0,.08); color: #1d1d1f; }
#game .content { padding: 16px 20px 20px; }
#game canvas { display: block; width: 100%; aspect-ratio: ${W} / ${H}; border-radius: 12px; background: #fff; touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: inset 0 0 0 1px rgba(0,0,0,.08); }
#game .gbar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; margin: 0 0 10px; font-size: 14px; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; }
#game .gbar .best { color: var(--muted); }
#game .how { margin: 12px 0 0; font-size: 14px; color: var(--muted); }
#game .over { display: none; margin-top: 12px; padding: 14px 16px; border-radius: 12px; background: #fff6d6; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
#game .over.on { display: flex; }
#game .over b { display: block; font: 800 24px/1.1 var(--serif); color: var(--ink); }
#game .over span { color: var(--ink-2); font-size: 14px; }
#game .over .new { color: #c0392b; font-weight: 700; }
`;
  document.head.appendChild(css);
  const dlg = document.createElement("dialog");
  dlg.id = "game"; dlg.setAttribute("aria-labelledby", "gameTitle");
  dlg.innerHTML = `<div class="sheet"><header><p class="kicker" id="gameKicker">Mini-game</p><h2 id="gameTitle">Game</h2><button class="close" type="button" aria-label="Close game">×</button></header>
<div class="content"><div class="gbar"><span id="gameScore"></span><span class="best" id="gameBest"></span></div><canvas id="gameCanvas" width="${W}" height="${H}" tabindex="0" aria-label="Game area"></canvas>
<div class="over" id="gameOver"><div><b id="gameResult"></b><span id="gameDetail"></span></div><button class="bigbtn" type="button" id="gameAgain">Play again</button></div>
<p class="how" id="gameHow"></p></div></div>`;
  document.body.appendChild(dlg);
  const $g = (id) => dlg.querySelector("#" + id);
  const canvas = $g("gameCanvas"), ctx = canvas.getContext("2d");
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  let run = null, raf = 0, lastT = 0, current = null;
  const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth || W;
    const scale = (w / W) * dpr;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  const bestText = (g, v) => v === null || v === undefined ? "Best: —" : `Best: ${g.unit === "$" ? "$" + v : g.unit === "s" ? v.toFixed(2) + " s" : v + (g.unit === "%" ? "%" : " " + g.unit)}`;

  function start(id) {
    const g = GAMES[id]; current = id;
    const api = { keys: new Set(), pointer: { x: 0, y: 0, down: false }, onKey: null, onTap: null, onAction: null,
      score: (t) => { $g("gameScore").textContent = t; },
      end: (value, big, detail) => {
        const key = "map-game-best-" + id, prev = store.get(key, null);
        const better = prev === null || (g.best === "low" ? value < prev : value > prev);
        if (better) store.set(key, value);
        $g("gameResult").textContent = big; $g("gameDetail").innerHTML = `${detail}${better && prev !== null ? ' · <span class="new">New best!</span>' : ""}`;
        $g("gameBest").textContent = bestText(g, better ? value : prev);
        $g("gameOver").classList.add("on");
        if (window.celebrate) window.celebrate();
      } };
    run = { g, api, game: g.make(api) };
    $g("gameOver").classList.remove("on");
    $g("gameBest").textContent = bestText(g, store.get("map-game-best-" + id, null));
    lastT = performance.now();
  }
  function frame(now) {
    if (!dlg.open || !run) { raf = 0; return; }
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    step(dt);
    raf = requestAnimationFrame(frame);
  }
  function step(dt) { run.game.update(dt); ctx.clearRect(0, 0, W, H); run.game.draw(ctx); }

  window.playMiniGame = (id, stopName) => {
    const g = GAMES[id]; if (!g) return;
    $g("gameKicker").textContent = `Mini-game${stopName ? " · " + stopName : ""}`;
    $g("gameTitle").textContent = g.title; $g("gameHow").textContent = g.how;
    dlg.showModal(); fit(); start(id); canvas.focus({ preventScroll: true });
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  };
  window.__game = { step: (dt) => run && step(dt), get run() { return run; } }; // for testing

  $g("gameAgain").onclick = () => { start(current); canvas.focus({ preventScroll: true }); };
  dlg.querySelector(".close").onclick = () => dlg.close();
  // (the loop stops itself once the dialog is closed; see frame())
  window.addEventListener("resize", () => { if (dlg.open) fit(); });

  const keyHandler = (down) => (e) => {
    if (!dlg.open || !run) return;
    if (e.key === "Escape") return;
    if (e.target.closest?.("button") && (e.key === "Enter" || e.key === " ")) return;
    e.stopPropagation();
    const k = KEYS[e.key]; if (k) { down ? run.api.keys.add(k) : run.api.keys.delete(k); e.preventDefault(); }
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"].includes(e.key)) e.preventDefault();
    if (down && e.repeat && e.key === " " && current !== "mallinckrodt") return;
    if (down && e.key === " " && run.api.onAction) run.api.onAction();
    if (run.api.onKey) run.api.onKey(e.key, down);
  };
  dlg.addEventListener("keydown", keyHandler(true));
  dlg.addEventListener("keyup", keyHandler(false));
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  canvas.addEventListener("pointerdown", (e) => {
    if (!run) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {}
    const p = pt(e); Object.assign(run.api.pointer, p, { down: true });
    if (run.api.onAction) run.api.onAction();
    if (run.api.onTap) run.api.onTap(p, true);
  });
  canvas.addEventListener("pointermove", (e) => { if (run && run.api.pointer.down) Object.assign(run.api.pointer, pt(e)); });
  const up = (e) => { if (!run) return; run.api.pointer.down = false; if (run.api.onTap) run.api.onTap(pt(e), false); };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
})();
