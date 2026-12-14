/* Beat Stage genre tab: Christmas.
   A painted winter-holiday stage: starlit or snowy-day sky, distant snowy mountains, a hillside village with
   warm windows and chimney smoke, layered pine forest, a big decorated tree whose lights chase on the beat,
   a frozen pond, northern lights, a string of party bulbs and falling snow that gusts on the bass.
   Static layers are painted once into offscreen canvases and rebuilt only when the theme changes. */
(window.BEAT_GENRES = window.BEAT_GENRES || []).push(function (api) {
  const { ctx, W, H, HOR, TAU, L, hs, col, fbm, vnoise, hash1, clamp, glint } = api;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const hmix = (a, b, f) => { const d = ((((b - a) % 360) + 540) % 360) - 180; return a + d * f; };
  const lerp = (a, b, f) => a + (b - a) * f;
  const fxOn = (id) => (api.fxOn ? api.fxOn(id) : true);

  /* ---------- scene colours, derived from the theme ---------- */
  let S = null, builtKey = '', built = false;
  function scene() {
    const d = !!api.dark, st = (api.stops && api.stops.length) ? api.stops : [[220, 50]];
    const h0 = st[0][0], h1 = (st[1] || st[0])[0], h2 = (st[2] || st[1] || st[0])[0], s0 = st[0][1];
    const sky = clamp(hmix(216, h0, 0.14), 196, 232);
    /* how warm the theme is (0 = cool blues/greens, 1 = ember orange): warms the night sky for cosy looks */
    const hd = Math.abs(((((h0 - 25) % 360) + 540) % 360) - 180), warm = clamp(1 - hd / 70, 0, 1);
    return {
      d, h0, h1, h2, s0, sky, warm,
      skyTop: d ? hs(hmix(sky + 6, 290, warm * 0.4), 52, 6) : hs(sky, 44, 62),
      skyMid: d ? hs(hmix(sky, 330, warm * 0.55), 42, 13 + warm * 2) : hs(sky - 6, 40, 76),
      skyHor: d ? hs(hmix(sky, warm > 0 ? 24 : h1, warm > 0 ? 0.3 + warm * 0.6 : 0.3), 36 + warm * 20, 24 + warm * 6) : hs(hmix(28, h1, 0.25), 58, 87),
      warmH: hmix(36, h1, 0.12),
      snowH: hmix(212, h0, 0.08),
      pineH: hmix(158, h0, 0.1)
    };
  }

  /* ---------- small painters shared by the cached layers ---------- */
  function glowSprite(h, s, l, size) {
    const c = mk(size, size), g = c.getContext('2d'), r = size / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, hs(h, s, Math.min(96, l + 30), 1)); gr.addColorStop(0.12, hs(h, s, l + 12, 0.85));
    gr.addColorStop(0.35, hs(h, s, l, 0.32)); gr.addColorStop(1, hs(h, s, l, 0));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }
  /* A painted fir: drooping tiers with a lit left side, needle strokes and snow along each bough. */
  function paintPine(g, x, base, h, w, P, seed) {
    const tiers = 6 + Math.floor(hash1(seed, 3) * 3), top = base - h;
    g.fillStyle = hs(25, 30, P.d ? 6 : 18); g.fillRect(x - w * 0.05, base - h * 0.12, w * 0.1, h * 0.14);
    for (let k = 0; k < tiers; k++) {
      const f0 = k / tiers, f1 = (k + 1.35) / tiers;
      const y0 = top + h * f0 * 0.9, y1 = top + h * Math.min(1, f1) * 0.9 + h * 0.04;
      const hw = w * 0.5 * (0.18 + 0.82 * Math.min(1, f1)) * (0.92 + hash1(seed + k, 5) * 0.16);
      const gr = g.createLinearGradient(x - hw, 0, x + hw, 0);
      gr.addColorStop(0, hs(P.h, P.s, P.l + 7)); gr.addColorStop(0.55, hs(P.h, P.s, P.l)); gr.addColorStop(1, hs(P.h, P.s * 0.8, P.l * 0.7));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y0);
      g.quadraticCurveTo(x - hw * 0.35, y0 + (y1 - y0) * 0.5, x - hw, y1);
      const n = 7;
      for (let j = 1; j <= n; j++) {
        const u = j / n, xx = x - hw + hw * 2 * u, sag = Math.sin(u * Math.PI) * (y1 - y0) * 0.1;
        g.lineTo(xx - hw / n, y1 - sag + (j % 2 ? -1 : 1) * h * 0.012 - hash1(seed * 7 + j + k * 13, 9) * h * 0.02);
        g.lineTo(xx, y1 - sag);
      }
      g.quadraticCurveTo(x + hw * 0.35, y0 + (y1 - y0) * 0.5, x, y0); g.closePath(); g.fill();
      /* needle texture */
      g.lineWidth = Math.max(0.6, w * 0.006);
      for (let j = 0; j < 10 + w * 0.15; j++) {
        const u = hash1(seed * 3 + j + k * 31, 11), v = hash1(seed * 5 + j + k * 17, 12);
        const yy = lerp(y0 + (y1 - y0) * 0.3, y1, v), half = (yy - y0) / (y1 - y0) * hw, xx = x - half + half * 2 * u;
        g.strokeStyle = hs(P.h, P.s, P.l + (u < 0.45 ? 10 : -3), 0.5);
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (u - 0.5) * w * 0.06, yy + w * 0.03); g.stroke();
      }
      /* snow resting on the bough */
      if (P.snow > 0) {
        g.fillStyle = hs(P.snowH, 30, P.snowL, P.snow);
        g.beginPath(); g.moveTo(x, y0 + (y1 - y0) * 0.05);
        g.quadraticCurveTo(x - hw * 0.3, y0 + (y1 - y0) * 0.45, x - hw * 0.92, y1 - (y1 - y0) * 0.12);
        for (let j = 0; j <= 6; j++) { const u = j / 6, xx = x - hw * 0.92 + hw * 1.6 * u; g.lineTo(xx, y1 - (y1 - y0) * (0.2 + 0.12 * Math.sin(u * Math.PI)) + hash1(seed + j * 3 + k, 21) * h * 0.012); }
        g.quadraticCurveTo(x + hw * 0.3, y0 + (y1 - y0) * 0.45, x, y0 + (y1 - y0) * 0.05); g.closePath(); g.fill();
      }
    }
  }
  const pinePal = (P2, depth) => ({
    d: S.d, h: S.pineH + depth * 18, s: S.d ? 32 - depth * 10 : 34 - depth * 14,
    l: S.d ? 7 + depth * 9 : 20 + depth * 34, snow: P2.snow, snowH: S.snowH, snowL: S.d ? 30 + (1 - depth) * 26 : 96
  });

  /* ---------- cached layers ---------- */
  const lay = {};
  const STARS = Array.from({ length: 190 }, (_, i) => ({ x: hash1(i, 1) * W, y: Math.pow(hash1(i, 2), 1.4) * HOR * 0.85, r: 0.4 + Math.pow(hash1(i, 3), 3) * 1.8, p: hash1(i, 4) * TAU, s: 0.8 + hash1(i, 5) * 2 }));
  const MOON = { x: W * 0.17, y: H * 0.15, r: 30 };
  const TREE = { cx: W * 0.795, top: 92, base: 462, bw: 150 };
  const POND = { cx: W * 0.33, cy: HOR + 46, rx: 230, ry: 30 };
  const HOUSES = [];
  const CHIMNEYS = [];
  let villageRidge = null;

  function buildBackdrop() {
    const c = lay.bg || (lay.bg = mk(W, H)), g = c.getContext('2d');
    g.clearRect(0, 0, W, H);
    const sk = g.createLinearGradient(0, 0, 0, HOR + 10);
    sk.addColorStop(0, S.skyTop); sk.addColorStop(0.6, S.skyMid); sk.addColorStop(1, S.skyHor);
    g.fillStyle = sk; g.fillRect(0, 0, W, HOR + 12);
    /* soft cloud banks: a painted haze in dark, low winter clouds by day */
    for (let i = 0; i < 26; i++) {
      const x = hash1(i, 30) * W, y = HOR * (0.2 + hash1(i, 31) * 0.55), rx = 120 + hash1(i, 32) * 220, ry = 18 + hash1(i, 33) * 30;
      const cg = g.createRadialGradient(x, y, 0, x, y, rx);
      cg.addColorStop(0, S.d ? hs(S.sky, 30, 30, 0.12) : hs(S.sky, 20, 96, 0.35)); cg.addColorStop(1, S.d ? hs(S.sky, 30, 30, 0) : hs(S.sky, 20, 96, 0));
      g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = cg; g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill(); g.restore();
    }
    /* two ranges of snowy mountains, light from the left */
    const ranges = [
      { base: HOR - 30, amp: 150, sc: 300, seed: 7, l: S.d ? 22 : 74, s: S.d ? 22 : 24, a: 0.85 },
      { base: HOR - 6, amp: 95, sc: 210, seed: 19, l: S.d ? 17 : 64, s: S.d ? 26 : 26, a: 1 }
    ];
    for (const r of ranges) {
      const ridge = (x) => r.base - Math.pow(fbm(x / r.sc, r.seed, 5), 1.6) * r.amp * 1.9;
      const mg = g.createLinearGradient(0, r.base - r.amp, 0, HOR + 10);
      mg.addColorStop(0, hs(S.snowH, r.s * 0.6, r.l + (S.d ? 8 : 12), r.a)); mg.addColorStop(1, hs(S.sky, r.s, r.l - 4, r.a));
      g.fillStyle = mg; g.beginPath(); g.moveTo(0, HOR + 12);
      for (let x = 0; x <= W; x += 4) g.lineTo(x, ridge(x));
      g.lineTo(W, HOR + 12); g.closePath(); g.fill();
      /* slope shading strokes */
      g.lineWidth = 2.2;
      for (let x = 0; x <= W; x += 2) {
        const y = ridge(x), sl = ridge(x + 3) - ridge(x - 3), len = 20 + vnoise(x / 23, r.seed + 4) * 60;
        if (sl > 0.4) g.strokeStyle = hs(S.sky + 10, r.s + 10, r.l - (S.d ? 9 : 16), (S.d ? 0.35 : 0.2) * r.a);
        else if (sl < -0.4) g.strokeStyle = hs(S.snowH, 20, r.l + (S.d ? 14 : 16), (S.d ? 0.4 : 0.3) * r.a);
        else continue;
        g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x + sl * 2, y + len); g.stroke();
      }
    }
    /* haze over the valley */
    const hz = g.createLinearGradient(0, HOR - 70, 0, HOR + 10);
    hz.addColorStop(0, hs(S.sky, 30, S.d ? 26 : 90, 0)); hz.addColorStop(1, hs(S.sky, 30, S.d ? 26 : 90, S.d ? 0.5 : 0.6));
    g.fillStyle = hz; g.fillRect(0, HOR - 70, W, 80);
    /* snowy ground with drifts */
    const gg = g.createLinearGradient(0, HOR, 0, H);
    gg.addColorStop(0, hs(S.snowH, 26, S.d ? 30 : 93)); gg.addColorStop(0.45, hs(S.snowH, 30, S.d ? 22 : 88)); gg.addColorStop(1, hs(S.snowH + 6, 34, S.d ? 13 : 78));
    g.fillStyle = gg; g.fillRect(0, HOR, W, H - HOR);
    for (let i = 0; i < 5; i++) {
      const y = HOR + 28 + i * 58 + hash1(i, 50) * 20, amp = 14 + i * 6;
      const ridge = (x) => y - fbm(x / (180 + i * 40), 60 + i, 4) * amp * 2;
      g.fillStyle = hs(S.snowH + 8, 36, S.d ? 11 + i : 74 + i, S.d ? 0.2 : 0.14);
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, ridge(x) + 6);
      g.lineTo(W, H); g.closePath(); g.fill();
      g.fillStyle = hs(S.snowH, 20, S.d ? 34 + i : 97, S.d ? 0.1 : 0.28);
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, ridge(x));
      for (let x = W; x >= 0; x -= 8) g.lineTo(x, ridge(x) + 3);
      g.closePath(); g.fill();
    }
    /* crystalline sparkle texture */
    for (let i = 0; i < 1800; i++) {
      const y = HOR + Math.pow(hash1(i, 80), 0.8) * (H - HOR), x = hash1(i, 81) * W, a = 0.1 + hash1(i, 82) * 0.4;
      g.fillStyle = S.d ? 'rgba(200,220,255,' + (a * 0.6).toFixed(2) + ')' : 'rgba(255,255,255,' + a.toFixed(2) + ')';
      g.fillRect(x, y, 1 + (y - HOR) / 260, 1);
    }
    /* moon */
    if (S.d) {
      const m = MOON, mg = g.createRadialGradient(m.x - 8, m.y - 8, 2, m.x, m.y, m.r);
      mg.addColorStop(0, '#fdfbf3'); mg.addColorStop(1, '#d8dbe6');
      g.fillStyle = mg; g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.fill();
      for (let i = 0; i < 14; i++) {
        const a = hash1(i, 90) * TAU, d = Math.sqrt(hash1(i, 91)) * m.r * 0.75;
        g.fillStyle = 'rgba(130,135,160,' + (0.08 + hash1(i, 92) * 0.12).toFixed(2) + ')';
        g.beginPath(); g.arc(m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, 2 + hash1(i, 93) * 6, 0, TAU); g.fill();
      }
    }
  }

  function buildVillage() {
    const c = lay.village || (lay.village = mk(W, H)), g = c.getContext('2d');
    g.clearRect(0, 0, W, H); HOUSES.length = 0; CHIMNEYS.length = 0;
    const x0 = 170, x1 = 1010;
    villageRidge = (x) => HOR - 18 - Math.sin(clamp((x - x0) / (x1 - x0), 0, 1) * Math.PI) * 44 - fbm(x / 140, 300, 4) * 16;
    /* the hill */
    const hg = g.createLinearGradient(0, HOR - 80, 0, HOR + 30);
    hg.addColorStop(0, hs(S.snowH, 22, S.d ? 32 : 95)); hg.addColorStop(1, hs(S.snowH, 28, S.d ? 24 : 88));
    g.fillStyle = hg; g.beginPath(); g.moveTo(x0 - 160, HOR + 30);
    for (let x = x0 - 160; x <= x1 + 160; x += 4) g.lineTo(x, x < x0 || x > x1 ? HOR + 4 - Math.max(0, 1 - Math.abs(x < x0 ? x - x0 : x - x1) / 160) * 18 : villageRidge(x));
    g.lineTo(x1 + 160, HOR + 30); g.closePath(); g.fill();
    /* tiny pines dotted on the hill behind the houses */
    for (let i = 0; i < 34; i++) {
      const x = x0 + hash1(i, 310) * (x1 - x0), b = villageRidge(x) + 4, h = 18 + hash1(i, 311) * 22;
      paintPine(g, x, b, h, h * 0.55, pinePal({ snow: 0.8 }, 0.55), 400 + i);
    }
    /* houses: wall, gable roof heavy with snow, chimney, windows recorded for the glow pass */
    const slots = [0.04, 0.13, 0.22, 0.35, 0.46, 0.6, 0.7, 0.82, 0.93];
    slots.forEach((u, i) => {
      const x = x0 + u * (x1 - x0) + (hash1(i, 320) - 0.5) * 20, w = 34 + hash1(i, 321) * 26, h = 22 + hash1(i, 322) * 14;
      const b = villageRidge(x) + 10 + hash1(i, 323) * 8, wallH = 26 + hash1(i, 324) * 20;
      const wallC = [[8, 45], [28, 40], [205, 20], [350, 40], [40, 30]][i % 5];
      const wl = S.d ? 14 : 46;
      const church = i === 4;
      const ww = church ? w * 0.8 : w;
      g.fillStyle = hs(wallC[0], wallC[1], wl); g.fillRect(x - ww / 2, b - wallH, ww, wallH);
      g.fillStyle = hs(wallC[0], wallC[1], wl - 6, 0.8); g.fillRect(x + ww * 0.18, b - wallH, ww * 0.32, wallH);
      /* chimney */
      if (!church) {
        const cx = x + ww * (hash1(i, 325) > 0.5 ? 0.22 : -0.26);
        g.fillStyle = hs(10, 25, S.d ? 12 : 34); g.fillRect(cx - 4, b - wallH - h * 0.9, 8, h * 0.7);
        g.fillStyle = hs(S.snowH, 20, S.d ? 60 : 98); g.fillRect(cx - 5, b - wallH - h * 0.95, 10, 3);
        CHIMNEYS.push({ x: cx, y: b - wallH - h * 0.95, ph: hash1(i, 326) * 10 });
      }
      /* roof covered in snow with soft drip edge */
      const rh = church ? h * 1.2 : h, ov = 6;
      g.fillStyle = hs(S.snowH, 24, S.d ? 52 : 98);
      g.beginPath(); g.moveTo(x - ww / 2 - ov, b - wallH + 3); g.lineTo(x, b - wallH - rh); g.lineTo(x + ww / 2 + ov, b - wallH + 3);
      for (let j = 8; j >= 0; j--) { const xx = x - ww / 2 - ov + (ww + ov * 2) * j / 8; g.lineTo(xx, b - wallH + 3 + (j % 2 ? 4 : 1) + hash1(i * 9 + j, 327) * 3); }
      g.closePath(); g.fill();
      g.fillStyle = hs(S.snowH + 10, 30, S.d ? 34 : 84, 0.8);
      g.beginPath(); g.moveTo(x, b - wallH - rh); g.lineTo(x + ww / 2 + ov, b - wallH + 3); g.lineTo(x + ww / 2 + ov - 6, b - wallH + 7); g.lineTo(x + 2, b - wallH - rh + 8); g.closePath(); g.fill();
      if (church) {
        const sx = x - ww * 0.22, sh = 70;
        g.fillStyle = hs(wallC[0], wallC[1], wl + 2); g.fillRect(sx - 9, b - wallH - sh * 0.5, 18, sh * 0.5 + 2);
        g.fillStyle = hs(S.snowH, 24, S.d ? 52 : 98); g.beginPath(); g.moveTo(sx - 12, b - wallH - sh * 0.5 + 2); g.lineTo(sx, b - wallH - sh * 1.05); g.lineTo(sx + 12, b - wallH - sh * 0.5 + 2); g.closePath(); g.fill();
        g.strokeStyle = hs(45, 60, S.d ? 55 : 40); g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, b - wallH - sh * 1.05); g.lineTo(sx, b - wallH - sh * 1.25); g.moveTo(sx - 4, b - wallH - sh * 1.17); g.lineTo(sx + 4, b - wallH - sh * 1.17); g.stroke();
        HOUSES.push({ x: sx, y: b - wallH - sh * 0.38, w: 6, h: 9, arch: true, ph: 3 });
      }
      /* windows (and a door) */
      const nw = ww > 46 ? 2 : 1;
      for (let k = 0; k < nw; k++) {
        const wx = x + (nw === 1 ? -ww * 0.12 : (k ? ww * 0.2 : -ww * 0.26)), wy = b - wallH * 0.62;
        g.fillStyle = hs(S.warmH, 30, S.d ? 10 : 22); g.fillRect(wx - 5.5, wy - 6.5, 11, 13);
        HOUSES.push({ x: wx, y: wy, w: 9, h: 11, ph: hash1(i * 3 + k, 330) * TAU, arch: church });
      }
      g.fillStyle = hs(20, 40, S.d ? 9 : 24); g.fillRect(x + ww * 0.12, b - 15, 8, 15);
      /* snow banked against the walls */
      g.fillStyle = hs(S.snowH, 22, S.d ? 30 : 94);
      g.beginPath(); g.ellipse(x, b + 1, ww * 0.7, 5, 0, 0, TAU); g.fill();
    });
    /* static window panes (the glow is added each frame) */
    lay.pane = lay.pane || mk(W, H);
    const pg = lay.pane.getContext('2d'); pg.clearRect(0, 0, W, H);
    for (const w of HOUSES) {
      const gr = pg.createLinearGradient(0, w.y - w.h / 2, 0, w.y + w.h / 2);
      gr.addColorStop(0, hs(S.warmH + 8, 100, 82)); gr.addColorStop(1, hs(S.warmH - 6, 95, 58));
      pg.fillStyle = gr; pg.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
      pg.fillStyle = hs(20, 40, 18, 0.85); pg.fillRect(w.x - 0.6, w.y - w.h / 2, 1.2, w.h); pg.fillRect(w.x - w.w / 2, w.y - 0.6, w.w, 1.2);
    }
  }

  function buildPines() {
    const back = lay.pineBack || (lay.pineBack = mk(W, H)), bg = back.getContext('2d');
    bg.clearRect(0, 0, W, H);
    /* far stand of pines along the valley floor, leaving the centre open for the village */
    for (let i = 0; i < 70; i++) {
      const u = hash1(i, 500), x = u < 0.5 ? u / 0.5 * W * 0.22 : W * 0.66 + (u - 0.5) / 0.5 * W * 0.36;
      const h = 60 + hash1(i, 501) * 70, b = HOR + 14 + hash1(i, 502) * 16;
      paintPine(bg, x, b, h, h * 0.45, pinePal({ snow: 0.85 }, 0.45 + hash1(i, 503) * 0.2), 600 + i);
    }
    const hz = bg.createLinearGradient(0, HOR - 120, 0, HOR + 30);
    hz.addColorStop(0, hs(S.sky, 30, S.d ? 24 : 92, 0)); hz.addColorStop(1, hs(S.sky, 30, S.d ? 24 : 92, S.d ? 0.28 : 0.35));
    bg.globalCompositeOperation = 'source-atop'; bg.fillStyle = hz; bg.fillRect(0, HOR - 120, W, 160); bg.globalCompositeOperation = 'source-over';
    /* big framing pines at the edges */
    const front = lay.pineFront || (lay.pineFront = mk(W, H)), fg = front.getContext('2d');
    fg.clearRect(0, 0, W, H);
    const big = [[-30, 560, 470, 230], [70, 520, 360, 170], [150, 500, 250, 120], [1200, 540, 430, 200], [1295, 580, 500, 230]];
    big.forEach((p, i) => paintPine(fg, p[0], p[1], p[2], p[3], pinePal({ snow: 0.95 }, i === 2 ? 0.14 : 0.02), 700 + i * 5));
    /* snowbank at their feet */
    for (const [x, y, rx] of [[60, 560, 230], [1230, 575, 200]]) {
      fg.save(); fg.translate(x, y + 14); fg.scale(1, 0.2);
      const sg = fg.createRadialGradient(0, -40, 10, 0, 0, rx);
      sg.addColorStop(0, hs(S.snowH, 22, S.d ? 30 : 97, 0.95)); sg.addColorStop(0.7, hs(S.snowH, 26, S.d ? 24 : 92, 0.7)); sg.addColorStop(1, hs(S.snowH, 30, S.d ? 20 : 88, 0));
      fg.fillStyle = sg; fg.beginPath(); fg.arc(0, 0, rx, 0, TAU); fg.fill(); fg.restore();
    }
  }

  const BULB_H = [[44, 96], [356, 90], [128, 70], [206, 90], [290, 70]];
  let bulbSprites = [], LIGHTS = [], ORN = [];
  function buildTree() {
    const T = TREE, pad = 40, cw = T.bw * 2 + pad * 2, ch = T.base - T.top + 120;
    const c = lay.tree || (lay.tree = mk(cw, ch)), g = c.getContext('2d');
    g.clearRect(0, 0, cw, ch);
    const ox = T.cx - cw / 2, oy = T.top - 30;
    lay.treeO = [ox, oy];
    const cx = cw / 2, top = T.top - oy, base = T.base - oy, ht = base - top;
    /* trunk */
    g.fillStyle = hs(22, 40, S.d ? 10 : 22); g.fillRect(cx - 12, base - 14, 24, 34);
    /* tiers of boughs, back to front */
    const tiers = 8, P = pinePal({ snow: 0 }, 0.1);
    for (let k = 0; k < tiers; k++) {
      const f0 = k / tiers, f1 = Math.min(1, (k + 1.6) / tiers), y0 = top + ht * f0 * 0.92, y1 = top + ht * f1;
      const hw = T.bw * (0.12 + 0.88 * f1);
      const gr = g.createRadialGradient(cx - hw * 0.4, y0 + (y1 - y0) * 0.4, 4, cx, y1, hw * 1.2);
      gr.addColorStop(0, hs(P.h - 6, 44, S.d ? 20 : 34)); gr.addColorStop(0.6, hs(P.h, 40, S.d ? 12 : 24)); gr.addColorStop(1, hs(P.h + 6, 36, S.d ? 6 : 14));
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx, y0);
      g.bezierCurveTo(cx - hw * 0.25, y0 + (y1 - y0) * 0.35, cx - hw * 0.75, y1 - (y1 - y0) * 0.2, cx - hw, y1);
      for (let j = 1; j <= 9; j++) {
        const u = j / 9, xx = cx - hw + hw * 2 * u, sag = Math.sin(u * Math.PI) * 6;
        g.quadraticCurveTo(xx - hw / 9, y1 + 8 - sag + hash1(j + k * 9, 40) * 6, xx, y1 - sag);
      }
      g.bezierCurveTo(cx + hw * 0.75, y1 - (y1 - y0) * 0.2, cx + hw * 0.25, y0 + (y1 - y0) * 0.35, cx, y0);
      g.closePath(); g.fill();
      /* needle strokes for texture */
      g.lineWidth = 1.1;
      for (let j = 0; j < 140; j++) {
        const v = Math.sqrt(hash1(j + k * 200, 41)), yy = lerp(y0 + 6, y1, v), half = (yy - y0) / (y1 - y0) * hw * 0.95, u = hash1(j + k * 200, 42);
        const xx = cx - half + half * 2 * u, lit = u < 0.4;
        g.strokeStyle = hs(P.h + (lit ? -8 : 4), 40, (S.d ? 14 : 28) + (lit ? 12 : -4) + hash1(j, 43) * 6, 0.55);
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (u - 0.5) * 12, yy + 6 + hash1(j, 44) * 6); g.stroke();
      }
      /* a dusting of snow on the bough tips */
      g.fillStyle = hs(S.snowH, 20, S.d ? 70 : 98, S.d ? 0.5 : 0.85);
      for (let j = 0; j < 9; j++) {
        const u = (j + 0.5) / 9, xx = cx - hw + hw * 2 * u;
        g.beginPath(); g.ellipse(xx, y1 - Math.sin(u * Math.PI) * 6 - 3, 5 + hash1(j + k, 45) * 6, 2.2, 0, 0, TAU); g.fill();
      }
    }
    /* gold tinsel swags */
    g.lineCap = 'round';
    for (let s = 0; s < 5; s++) {
      const y = top + ht * (0.24 + s * 0.17), hw = T.bw * (0.12 + 0.88 * ((y - top) / ht)) * 0.92;
      for (const [lw, a, l] of [[5, 0.35, 34], [2.2, 0.9, 62], [0.8, 0.9, 86]]) {
        g.strokeStyle = hs(44, 80, S.d ? l - 8 : l, a); g.lineWidth = lw;
        g.beginPath(); g.moveTo(cx - hw, y - 10); g.quadraticCurveTo(cx, y + 26, cx + hw, y + 10); g.stroke();
      }
    }
    /* wrapped gifts */
    const gifts = [[-110, 62, 44, 356], [-62, 46, 34, 140], [70, 58, 50, 44], [122, 40, 30, 210], [8, 36, 26, 300]];
    for (const [dx, w, h, hue] of gifts) {
      const x = cx + dx - w / 2, y = base + 18 - h;
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, hs(hue, 60, S.d ? 34 : 54)); gr.addColorStop(1, hs(hue, 60, S.d ? 18 : 36));
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = hs(hue + 20, 30, S.d ? 50 : 72, 0.35); g.fillRect(x, y, w, h * 0.18);
      g.fillStyle = hs(46, 80, S.d ? 52 : 62); g.fillRect(x + w * 0.44, y, w * 0.12, h); g.fillRect(x, y + h * 0.42, w, h * 0.12);
      g.beginPath(); g.ellipse(x + w * 0.4, y - 4, 7, 4, -0.5, 0, TAU); g.ellipse(x + w * 0.6, y - 4, 7, 4, 0.5, 0, TAU); g.fill();
    }
    /* light positions along swags that drape across the boughs */
    LIGHTS = []; let idx = 0;
    for (let s = 0; s < 7; s++) {
      const yb = top + ht * (0.12 + s * 0.128), hw = T.bw * (0.12 + 0.88 * ((yb - top) / ht)) * 0.88;
      const n = Math.max(4, Math.round(hw / 13));
      for (let j = 0; j <= n; j++) {
        const u = j / n, x = cx - hw + hw * 2 * u, y = yb + Math.sin(u * Math.PI) * 14 - (u - 0.5) * 10;
        LIGHTS.push({ x: x + ox, y: y + oy, i: idx++, c: (j + s * 2) % BULB_H.length, ph: hash1(idx, 600) * TAU });
      }
    }
    /* baubles: painted once, glints added per frame */
    ORN = [];
    for (let i = 0; i < 26; i++) {
      const v = 0.18 + hash1(i, 610) * 0.78, y = top + ht * v, hw = T.bw * (0.12 + 0.88 * v) * 0.8, x = cx + (hash1(i, 611) * 2 - 1) * hw;
      const r = 6 + hash1(i, 612) * 5, hue = [356, 44, 210, S.h0, 0][i % 5], sat = hue === 0 ? 0 : 70;
      const bg2 = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      bg2.addColorStop(0, hs(hue, sat, 90)); bg2.addColorStop(0.35, hs(hue, sat, S.d ? 48 : 52)); bg2.addColorStop(1, hs(hue, sat, S.d ? 14 : 24));
      g.fillStyle = hs(44, 50, 60); g.fillRect(x - 2, y - r - 3, 4, 3);
      g.fillStyle = bg2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      ORN.push({ x: x + ox - r * 0.35, y: y + oy - r * 0.35, r, ph: hash1(i, 613) * TAU });
    }
    bulbSprites = BULB_H.map(([h, s], k) => glowSprite(k === 4 ? S.h0 : h, s, S.d ? 58 : 52, 64));
  }

  function buildPond() {
    const P = POND, c = lay.pond || (lay.pond = mk(P.rx * 2 + 40, P.ry * 2 + 40)), g = c.getContext('2d');
    const cx = P.rx + 20, cy = P.ry + 20;
    g.clearRect(0, 0, c.width, c.height);
    /* snow bank rim */
    { const rg = g.createRadialGradient(0, 0, P.rx * 0.9, 0, 0, P.rx + 18); rg.addColorStop(0, hs(S.snowH + 8, 30, S.d ? 16 : 80, 0.9)); rg.addColorStop(1, hs(S.snowH + 8, 30, S.d ? 16 : 80, 0)); g.save(); g.translate(cx, cy - 2); g.scale(1, (P.ry + 8) / (P.rx + 18)); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, P.rx + 18, 0, TAU); g.fill(); g.restore(); }
    g.save(); g.beginPath(); g.ellipse(cx, cy, P.rx, P.ry, 0, 0, TAU); g.clip();
    const ig = g.createLinearGradient(0, cy - P.ry, 0, cy + P.ry);
    ig.addColorStop(0, S.d ? hs(S.sky, 40, 28) : hs(S.sky - 10, 40, 78)); ig.addColorStop(1, S.d ? hs(S.sky + 10, 50, 12) : hs(S.sky, 50, 58));
    g.fillStyle = ig; g.fillRect(0, 0, c.width, c.height);
    /* frosted patches and skate scratches */
    for (let i = 0; i < 18; i++) {
      const x = cx + (hash1(i, 700) - 0.5) * P.rx * 1.8, y = cy + (hash1(i, 701) - 0.5) * P.ry * 1.5, r = 20 + hash1(i, 702) * 50;
      const fg = g.createRadialGradient(x, y, 0, x, y, r);
      fg.addColorStop(0, 'rgba(255,255,255,' + (S.d ? 0.08 : 0.25) + ')'); fg.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.translate(x, y); g.scale(1, 0.3); g.translate(-x, -y); g.fillStyle = fg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
    }
    g.lineWidth = 0.7; g.strokeStyle = 'rgba(255,255,255,' + (S.d ? 0.18 : 0.45) + ')';
    for (let i = 0; i < 22; i++) {
      const x = cx + (hash1(i, 710) - 0.5) * P.rx * 1.6, y = cy + (hash1(i, 711) - 0.5) * P.ry * 1.4, l = 20 + hash1(i, 712) * 70;
      g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y + (hash1(i, 713) - 0.5) * 10, x + l, y + (hash1(i, 714) - 0.5) * 8); g.stroke();
    }
    g.restore();
    /* snow lip along the near edge */
    g.strokeStyle = hs(S.snowH, 20, S.d ? 40 : 98, 0.9); g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, cy, P.rx, P.ry, 0, 0.1, Math.PI - 0.1); g.stroke();
  }

  function buildAll() {
    S = scene();
    buildBackdrop(); buildVillage(); buildPines(); buildTree(); buildPond();
    lay.flakes = [6, 10, 17].map(glowSpriteFlake);
    lay.puff = (() => { const c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, S.d ? 'rgba(170,180,205,0.35)' : 'rgba(250,250,255,0.6)'); gr.addColorStop(1, 'rgba(200,210,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
    lay.warm = glowSprite(S.warmH, 95, 60, 96);
    lay.star = glowSprite(48, 100, 70, 128);
    lay.aur = [hmix(140, S.h0, 0.15), hmix(175, S.h1, 0.2), hmix(285, S.h2, 0.3)].map((h, k) => {
      const c = mk(4, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      const h2 = k === 0 ? 300 : h + 40;
      gr.addColorStop(0, hs(h2, 70, 60, 0)); gr.addColorStop(0.45, hs(h2, 70, 62, 0.25)); gr.addColorStop(0.82, hs(h, 85, 62, 0.9)); gr.addColorStop(1, hs(h, 90, 70, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return c;
    });
    built = true;
  }
  function glowSpriteFlake(sz) {
    const c = mk(sz, sz), g = c.getContext('2d'), r = sz / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(250,252,255,0.85)'); gr.addColorStop(0.7, 'rgba(225,235,255,0.25)'); gr.addColorStop(1, 'rgba(225,235,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, sz, sz); return c;
  }
  function ensure() {
    const k = (api.dark ? 'd' : 'l') + JSON.stringify(api.stops || []);
    if (!built || k !== builtKey) { builtKey = k; buildAll(); }
  }

  /* ---------- per-frame drawing ---------- */
  function backdrop(t, dt) {
    ensure();
    const I = api.I;
    ctx.drawImage(lay.bg, 0, 0);
    if (S.d) {
      ctx.fillStyle = '#fff';
      for (const s of STARS) {
        const tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p);
        ctx.globalAlpha = clamp(tw * (0.45 + L.treble * 0.55) * (1 - s.y / HOR * 0.8), 0, 1);
        ctx.fillRect(s.x, s.y, s.r * 1.4, s.r * 1.4);
      }
      ctx.globalAlpha = 1;
      const m = MOON, gr = m.r * (3.5 + L.bass * 1.6 * I);
      const g = ctx.createRadialGradient(m.x, m.y, m.r * 0.9, m.x, m.y, gr);
      g.addColorStop(0, 'rgba(235,240,255,0.28)'); g.addColorStop(1, 'rgba(235,240,255,0)');
      ctx.fillStyle = g; ctx.fillRect(m.x - gr, m.y - gr, gr * 2, gr * 2);
    } else {
      /* low winter sun behind thin cloud */
      const sx = W * 0.2, sy = H * 0.2, r = 160 + L.bass * 40 * I;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
      g.addColorStop(0, 'rgba(255,250,235,0.8)'); g.addColorStop(0.15, 'rgba(255,240,215,0.35)'); g.addColorStop(1, 'rgba(255,240,215,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    /* glitter on the snow, a few crystals catching the light with the treble */
    for (let i = 0; i < 16; i++) {
      const ph = t * (0.7 + hash1(i, 95)) + hash1(i, 96) * TAU, a = Math.pow(Math.max(0, Math.sin(ph)), 8) * (0.45 + L.treble * 0.6);
      if (a < 0.05) continue;
      const cyc = Math.floor(ph / TAU), x = hash1(i * 31 + cyc, 97) * W, y = HOR + 30 + hash1(i * 17 + cyc, 98) * (H - HOR - 40);
      glint(x, y, 3 + a * 6, clamp(a, 0, 1));
    }
  }

  /* northern lights: curtains of light swept by noise; bass lifts them, beats brighten */
  let aurBoost = 0;
  function fxAurora(t, dt) {
    ensure();
    const I = api.I;
    aurBoost = Math.max(0, aurBoost - dt * 1.2);
    ctx.save(); ctx.globalCompositeOperation = S.d ? 'lighter' : 'source-over';
    const bands = [{ y: 175, amp: 55, sp: 0.05, seed: 900, k: 0, a: 0.3, ph: 0 }, { y: 225, amp: 40, sp: 0.08, seed: 930, k: 1, a: 0.22, ph: 2 }];
    for (const b of bands) {
      const img = lay.aur[b.k], step = 8, wid = step * 3.5;
      for (let x = -wid; x < W + step; x += step) {
        const n = fbm(x / 420 + t * b.sp, b.seed, 3);
        const y = b.y + (n - 0.5) * b.amp * 3 + Math.sin(x / 260 + t * 0.25 + b.ph) * 70;
        const flick = 0.72 + 0.28 * vnoise(x / 22 + t * 1.6, b.seed + 5);
        const hgt = 80 + vnoise(x / 150 + t * 0.2, b.seed + 9) * 110 + L.bass * 60 * I;
        const gap = Math.pow(vnoise(x / 260 + t * 0.06, b.seed + 13), 1.5) * 1.8, a = gap * b.a * flick * (0.6 + L.mid * 0.35 + aurBoost * 0.45) * (S.d ? 1 : 0.35) * clamp(1.15 - Math.abs(x - W * 0.45) / (W * 0.55), 0.1, 1);
        if (a < 0.02) continue;
        ctx.globalAlpha = clamp(a, 0, 1);
        ctx.drawImage(img, x, y - hgt, wid, hgt + 10);
      }
    }
    ctx.restore();
  }

  /* hillside village: window glow pulses with the bass, chimney smoke drifts */
  function fxVillage(t, dt) {
    ensure();
    const I = api.I;
    ctx.drawImage(lay.village, 0, 0);
    /* smoke */
    for (const c of CHIMNEYS) {
      for (let k = 0; k < 6; k++) {
        const life = ((t * 0.22 + k / 6 + c.ph) % 1), r = 6 + life * 26;
        const x = c.x + life * 40 + Math.sin(t * 0.8 + k + c.ph) * 6 * life, y = c.y - life * 70;
        ctx.globalAlpha = (1 - life) * Math.min(1, life * 5) * (S.d ? 0.5 : 0.7);
        ctx.drawImage(lay.puff, x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(lay.pane, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = S.d ? 'lighter' : 'source-over';
    for (const w of HOUSES) {
      const fl = 0.75 + 0.25 * vnoise(t * 3 + w.ph * 5, 11), r = (S.d ? 26 : 16) * (0.85 + L.bass * 0.45 * I + L.beat * 0.15);
      ctx.globalAlpha = clamp(fl * (S.d ? 0.75 : 0.45), 0, 1);
      ctx.drawImage(lay.warm, w.x - r, w.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  /* pine forest: far stand plus big framing firs that lean with the music */
  function fxPines(t, dt) {
    ensure();
    const I = api.I;
    ctx.drawImage(lay.pineBack, 0, 0);
    const sk = Math.sin(t * 0.7) * 0.006 + (L.bass * 0.01 + gust * 0.012) * I;
    ctx.save(); ctx.translate(0, H); ctx.transform(1, 0, -sk, 1, 0, 0); ctx.translate(0, -H);
    ctx.drawImage(lay.pineFront, 0, 0);
    ctx.restore();
  }

  /* the big tree: chasing lights advance on each beat, twinkle with the treble, star pulses with the bass */
  let chase = 0;
  function fxTree(t, dt) {
    ensure();
    const I = api.I, T = TREE;
    chase += dt * (1.2 + L.mid * 2 * I);
    /* warm pool of light on the snow */
    const pr = 220 + L.bass * 60 * I;
    const pg = ctx.createRadialGradient(T.cx, T.base + 10, 10, T.cx, T.base + 10, pr);
    pg.addColorStop(0, hs(S.warmH, 90, S.d ? 55 : 75, S.d ? 0.35 : 0.3)); pg.addColorStop(1, hs(S.warmH, 90, 60, 0));
    ctx.save(); ctx.translate(T.cx, T.base + 10); ctx.scale(1, 0.35); ctx.translate(-T.cx, -(T.base + 10));
    ctx.fillStyle = pg; ctx.fillRect(T.cx - pr, T.base + 10 - pr, pr * 2, pr * 2); ctx.restore();
    ctx.drawImage(lay.tree, lay.treeO[0], lay.treeO[1]);
    /* bauble glints */
    for (const o of ORN) {
      const a = clamp(0.3 + 0.35 * Math.sin(t * 2 + o.ph) + L.beat * 0.4, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,' + (a * 0.85).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.28, 0, TAU); ctx.fill();
    }
    /* lights */
    ctx.save(); ctx.globalCompositeOperation = S.d ? 'lighter' : 'source-over';
    const head = Math.floor(chase);
    for (const b of LIGHTS) {
      const ph = ((b.i - head) % 7 + 7) % 7, on = ph < 2 ? 1 : ph < 3 ? 0.55 : 0.25;
      const tw = 0.8 + 0.2 * Math.sin(t * 7 + b.ph) + L.treble * 0.25 * Math.sin(t * 23 + b.ph * 3);
      const br = clamp(on * tw * (0.7 + L.beat * 0.5 * I), 0.12, 1.4);
      const r = (S.d ? 15 : 10) * (0.55 + br * 0.6);
      ctx.globalAlpha = clamp(br * (S.d ? 0.95 : 0.85), 0, 1);
      ctx.drawImage(bulbSprites[b.c], b.x - r, b.y - r, r * 2, r * 2);
    }
    ctx.restore();
    /* star topper */
    const sx = T.cx, sy = T.top - 6, sr = 17 * (1 + L.bass * 0.18 * I + L.beat * 0.08);
    const gr = 60 + L.bass * 50 * I + L.beat * 20;
    ctx.save(); ctx.globalCompositeOperation = S.d ? 'lighter' : 'source-over'; ctx.globalAlpha = S.d ? 0.9 : 0.75;
    ctx.drawImage(lay.star, sx - gr, sy - gr, gr * 2, gr * 2); ctx.restore();
    ctx.save(); ctx.translate(sx, sy);
    if (L.beat > 0.3) { ctx.save(); ctx.rotate(t * 0.4); glint(0, 0, sr * (1.1 + L.beat * 0.9), clamp(L.beat * 0.7, 0, 1)); ctx.restore(); }
    const sg = ctx.createLinearGradient(0, -sr, 0, sr); sg.addColorStop(0, '#fff6c8'); sg.addColorStop(0.5, '#f4c84a'); sg.addColorStop(1, '#b8831c');
    ctx.fillStyle = sg; ctx.strokeStyle = 'rgba(120,80,10,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * 0.45 : sr; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,240,0.6)'; ctx.beginPath(); ctx.moveTo(0, -sr); ctx.lineTo(-sr * 0.2, -sr * 0.2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* frozen pond: a sheen sweeps across the ice, rings of light on beats */
  const rings = [];
  function fxPond(t, dt) {
    ensure();
    const P = POND, I = api.I;
    ctx.drawImage(lay.pond, P.cx - P.rx - 20, P.cy - P.ry - 20);
    ctx.save(); ctx.beginPath(); ctx.ellipse(P.cx, P.cy, P.rx, P.ry, 0, 0, TAU); ctx.clip();
    /* reflected moon or sun streak */
    const rx = S.d ? MOON.x : W * 0.2, rg = ctx.createLinearGradient(rx - 30, 0, rx + 30, 0);
    rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.5, 'rgba(255,252,240,' + (S.d ? 0.35 : 0.5) * (0.7 + L.bass * 0.5) + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(rx - 30, P.cy - P.ry, 60, P.ry * 2);
    if (S.d && fxOn('aurora')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(0.35 + L.mid * 0.2 + aurBoost * 0.25, 0, 1);
      ctx.drawImage(lay.aur[0], P.cx - P.rx, P.cy + P.ry, P.rx * 2, -P.ry * 2.2); ctx.restore();
    }
    const sx = P.cx - P.rx * 1.3 + ((t * 0.12) % 1) * P.rx * 2.6;
    const sh = ctx.createLinearGradient(sx - 80, 0, sx + 80, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,' + (0.15 + L.mid * 0.2 + L.beat * 0.15).toFixed(2) + ')'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(sx - 60, P.cy - P.ry); ctx.lineTo(sx + 20, P.cy - P.ry); ctx.lineTo(sx + 60, P.cy + P.ry); ctx.lineTo(sx - 20, P.cy + P.ry); ctx.closePath(); ctx.fill();
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i]; q.r = Math.max(1, q.r + Math.max(0, dt) * (60 + L.bass * 60 * I)); q.a -= Math.max(0, dt) * 0.6;
      if (q.a <= 0) { rings.splice(i, 1); continue; }
      ctx.strokeStyle = hs(S.warmH, 80, 85, q.a * (S.d ? 0.4 : 0.6)); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * 0.14, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const ph = t * 1.3 + i * 1.7, a = Math.pow(Math.max(0, Math.sin(ph)), 6) * (0.4 + L.treble * 0.6);
      if (a > 0.05) glint(P.cx + Math.sin(i * 7.3 + Math.floor(ph / TAU)) * P.rx * 0.8, P.cy + Math.cos(i * 3.1) * P.ry * 0.5, 3 + a * 6, clamp(a, 0, 1));
    }
  }

  /* party bulbs strung across the top of the frame */
  const SWAGS = [[-20, 430], [430, 850], [850, 1300]];
  const GARL = [];
  SWAGS.forEach(([a, b], s) => { for (let j = 1; j < 12; j++) GARL.push({ u: j / 12, a, b, i: s * 12 + j, c: (s * 11 + j) % 5, sw: hash1(j + s * 12, 800) }); });
  const swagY = (a, b, u) => -4 + Math.sin(u * Math.PI) * 54 + (b - a) * 0;
  function fxGarland(t, dt) {
    ensure();
    const I = api.I;
    ctx.save(); ctx.lineCap = 'round';
    for (const [a, b] of SWAGS) {
      ctx.strokeStyle = S.d ? 'rgba(20,40,28,0.95)' : 'rgba(30,60,40,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(a, swagY(a, b, 0));
      for (let k = 1; k <= 20; k++) { const u = k / 20; ctx.lineTo(lerp(a, b, u), swagY(a, b, u)); }
      ctx.stroke();
    }
    const head = Math.floor(chase * 0.8) + (beatCount % 2) * 2;
    for (const p of GARL) {
      const x = lerp(p.a, p.b, p.u), y = swagY(p.a, p.b, p.u), sway = Math.sin(t * 2 + p.sw * 6) * 0.12 + gust * 0.25 * Math.sin(t * 5 + p.i) * I;
      const on = ((p.i + head) % 4) < 2 ? 1 : 0.3, br = clamp(on * (0.75 + L.beat * 0.4), 0, 1.2);
      ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
      if (S.d || br > 0.5) {
        ctx.globalCompositeOperation = S.d ? 'lighter' : 'source-over'; ctx.globalAlpha = clamp(br * (S.d ? 0.9 : 0.55), 0, 1);
        const r = 26 * (0.6 + br * 0.5); ctx.drawImage(bulbSprites[p.c], -r, 14 - r, r * 2, r * 2);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      const [h, s] = p.c === 4 ? [S.h0, 70] : BULB_H[p.c];
      ctx.fillStyle = '#2c3b30'; ctx.fillRect(-3, 0, 6, 6);
      ctx.fillStyle = hs(h, s, 30 + br * 40); ctx.beginPath(); ctx.moveTo(-4.5, 6); ctx.bezierCurveTo(-7, 14, -4, 22, 0, 24); ctx.bezierCurveTo(4, 22, 7, 14, 4.5, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + br * 0.4).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(-1.8, 12, 1.2, 4, 0.1, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* falling snow overlay: three depths, gusts on the bass and beats */
  const FLAKES = Array.from({ length: 240 }, (_, i) => { const z = Math.pow(hash1(i, 852), 1.6), ph = hash1(i, 853) * TAU; return { x: hash1(i, 850) * W, y: hash1(i, 851) * H, z, l: z < 0.33 ? 0 : z < 0.7 ? 1 : 2, c: Math.cos(ph), s: Math.sin(ph) }; });
  let gust = 0, gustDir = 1, beatCount = 0;
  function fxSnow(t, dt) {
    ensure();
    const I = api.I;
    gust = Math.max(0, gust - dt * 0.7);
    const wind = 14 + Math.sin(t * 0.13) * 10 + gust * 160 * gustDir * I + L.bass * 25 * I;
    const fall = dt * (1 + gust * 0.4), sw0 = Math.sin(t * 0.9), sw1 = Math.cos(t * 0.9);
    for (let layer = 0; layer < 3; layer++) {
      const spr = lay.flakes[layer], hw = spr.width / 2;
      ctx.globalAlpha = [0.55, 0.75, 0.95][layer];
      for (const f of FLAKES) {
        if (f.l !== layer) continue;
        const z = f.z;
        f.y += (18 + z * 62) * fall;
        f.x += (wind * (0.35 + z) + (sw0 * f.c + sw1 * f.s) * 14 * (0.4 + z)) * dt;
        if (f.y > H + 10) { f.y = -10; f.x = Math.random() * W; }
        if (f.x > W + 12) f.x -= W + 24; else if (f.x < -12) f.x += W + 24;
        ctx.drawImage(spr, (f.x - hw) | 0, (f.y - hw) | 0);
      }
    }
    ctx.globalAlpha = 1;
  }

  function onBeat() {
    beatCount++;
    chase += 1;
    aurBoost = Math.min(1, aurBoost + 0.6);
    if (L.bass > 0.45) { gust = Math.min(1, gust + 0.35 * L.bass); if (Math.random() < 0.15) gustDir = -gustDir; }
    if (rings.length < 6) rings.push({ x: POND.cx + (Math.random() - 0.5) * POND.rx * 1.2, y: POND.cy + (Math.random() - 0.5) * POND.ry * 0.8, r: 2, a: 1 });
  }

  /* ---------- props (unit space: x -0.5..0.5 across the prop width) ---------- */
  const bounce = (b, f) => b * Math.cos((1 - b) * f);
  function fur(x0, x1, y, h, t, fx) {
    /* fluffy white trim: a soft band with bumpy edges and a little shading */
    const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#eef1f6'); g.addColorStop(1, '#c4cbd8');
    ctx.fillStyle = g; ctx.beginPath();
    const n = 14;
    ctx.moveTo(x0, y);
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), bend = -Math.sin(i / n * Math.PI) * 0.03; ctx.arc(x, y - h * 0.32 + bend, h * 0.3 + hash1(i, 3) * h * 0.08, Math.PI, 0); }
    for (let i = n; i >= 0; i--) { const x = lerp(x0, x1, i / n), bend = -Math.sin(i / n * Math.PI) * 0.03; ctx.arc(x, y + h * 0.3 + bend, h * 0.3 + hash1(i, 4) * h * 0.08, 0, Math.PI); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,160,180,0.6)'; ctx.lineWidth = 0.006; ctx.stroke();
    ctx.fillStyle = 'rgba(170,180,200,0.35)';
    for (let i = 0; i < 26; i++) { const x = lerp(x0, x1, hash1(i, 6)), yy = y + (hash1(i, 7) - 0.3) * h * 0.6 - Math.sin((x - x0) / (x1 - x0) * Math.PI) * 0.03; ctx.beginPath(); ctx.arc(x, yy, 0.008, 0, TAU); ctx.fill(); }
  }
  function pom(x, y, r, t, fx) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e9edf3'); g.addColorStop(1, '#b6bfcf');
    ctx.fillStyle = g; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = r * (0.9 + hash1(i, 9) * 0.2); ctx.arc(x + Math.cos(a) * rr * 0.75, y + Math.sin(a) * rr * 0.75, r * 0.32, 0, TAU); }
    ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, TAU); ctx.fill();
    if (fx.beat > 0.6 || fx.sparkle > 0.5) glint(x + r * 0.3, y - r * 0.4, r * (0.8 + fx.beat), clamp(Math.max(fx.beat, fx.sparkle), 0, 1));
  }
  function bell(x, y, r, rot, t, fx) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const g = ctx.createRadialGradient(-r * 0.35, r * 0.4, r * 0.1, 0, r * 0.8, r * 1.4);
    g.addColorStop(0, '#fff3b8'); g.addColorStop(0.45, '#e8b730'); g.addColorStop(1, '#8a5f0c');
    ctx.fillStyle = '#8a5f0c'; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, r * 0.75, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,10,0.85)'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.95); ctx.lineTo(r * 0.6, r * 0.95); ctx.stroke();
    ctx.fillStyle = '#4a320a'; ctx.beginPath(); ctx.arc(0, r * 1.25, r * 0.16, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, r * 0.4, r * 0.18, r * 0.3, -0.5, 0, TAU); ctx.fill();
    if (fx.beat > 0.5) glint(r * 0.4, r * 0.3, r * (1.2 + fx.beat * 1.5), clamp(fx.beat, 0, 1));
    ctx.restore();
  }

  function drawSanta(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const b = bounce(fx.beat, 11), tipX = 0.47 + b * 0.02, tipY = -0.2 + b * 0.07;
    /* red velvet cone flopping to the right */
    const g = ctx.createRadialGradient(-0.12, -0.38, 0.02, 0, -0.15, 0.6);
    g.addColorStop(0, '#f0504a'); g.addColorStop(0.5, '#c4161c'); g.addColorStop(1, '#6e0a10');
    ctx.fillStyle = g; ctx.strokeStyle = '#4e0609'; ctx.lineWidth = 0.008;
    ctx.beginPath(); ctx.moveTo(-0.38, -0.02);
    ctx.bezierCurveTo(-0.4, -0.3, -0.18, -0.55, 0.06, -0.53);
    ctx.bezierCurveTo(0.28, -0.52, 0.4, -0.4, tipX, tipY);
    ctx.bezierCurveTo(0.38, -0.33, 0.27, -0.38, 0.2, -0.33);
    ctx.bezierCurveTo(0.3, -0.24, 0.38, -0.12, 0.38, -0.02);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    /* fold shading */
    ctx.strokeStyle = 'rgba(70,5,10,0.45)'; ctx.lineWidth = 0.025;
    ctx.beginPath(); ctx.moveTo(0.2, -0.33); ctx.quadraticCurveTo(0.1, -0.3, 0.02, -0.16); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,160,0.35)'; ctx.lineWidth = 0.02;
    ctx.beginPath(); ctx.moveTo(-0.3, -0.1); ctx.quadraticCurveTo(-0.28, -0.36, -0.06, -0.48); ctx.stroke();
    fur(-0.42, 0.42, 0.02, 0.13, t, fx);
    pom(tipX + 0.01, tipY + 0.03, 0.075, t, fx);
    ctx.restore();
  }

  function drawAntlers(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* velvet headband */
    ctx.strokeStyle = '#5a2a16'; ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.moveTo(-0.33, 0.12); ctx.quadraticCurveTo(0, -0.16, 0.33, 0.12); ctx.stroke();
    ctx.strokeStyle = '#8b4a2b'; ctx.lineWidth = 0.032;
    ctx.beginPath(); ctx.moveTo(-0.33, 0.12); ctx.quadraticCurveTo(0, -0.16, 0.33, 0.12); ctx.stroke();
    const sway = Math.sin(t * 2.2) * 0.02 + bounce(fx.beat, 9) * 0.05;
    const branch = (pts, w0, w1, sgn) => {
      for (const [lw, c] of [[1.25, '#3b2414'], [1, null], [0.35, 'rgba(255,230,200,0.45)']]) {
        for (let i = 0; i < pts.length - 1; i++) {
          const f = i / (pts.length - 1), w = lerp(w0, w1, f) * lw;
          if (c) ctx.strokeStyle = c; else { const g = ctx.createLinearGradient(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); g.addColorStop(0, '#9a6a42'); g.addColorStop(1, '#d9b48a'); ctx.strokeStyle = g; }
          ctx.lineWidth = w; ctx.beginPath();
          const ox = lw < 1 ? -sgn * w * 0.6 : 0;
          ctx.moveTo(pts[i][0] + ox, pts[i][1]); ctx.lineTo(pts[i + 1][0] + ox, pts[i + 1][1]); ctx.stroke();
        }
      }
    };
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 0.2, -0.04); ctx.rotate(s * sway);
      const P = (pts) => pts.map(([x, y]) => [x * s, y]);
      branch(P([[0, 0], [0.05, -0.14], [0.04, -0.28], [0.1, -0.44]]), 0.05, 0.018, s);
      branch(P([[0.045, -0.11], [0.15, -0.18], [0.19, -0.29]]), 0.03, 0.014, s);
      branch(P([[0.045, -0.24], [-0.04, -0.35]]), 0.026, 0.012, s);
      branch(P([[0.06, -0.33], [0.17, -0.41]]), 0.022, 0.011, s);
      ctx.restore();
    }
    /* holly bow and a little bell that swings on the beat */
    ctx.fillStyle = '#b3121b';
    ctx.beginPath(); ctx.ellipse(0.24, -0.04, 0.05, 0.03, -0.5, 0, TAU); ctx.ellipse(0.34, -0.02, 0.05, 0.03, 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7d0b12'; ctx.beginPath(); ctx.arc(0.29, -0.03, 0.02, 0, TAU); ctx.fill();
    bell(0.29, -0.01, 0.045, Math.sin(t * 3) * 0.15 + bounce(fx.beat, 12) * 0.6, t, fx);
    ctx.restore();
  }

  function hollyLeaf(len, wid) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    const n = 4;
    for (let i = 1; i <= n; i++) { const u = i / n; ctx.quadraticCurveTo(len * (u - 0.5 / n), -wid * Math.sin((u - 0.5 / n) * Math.PI) * 0.6, len * u, -wid * Math.sin(u * Math.PI) - (i < n ? wid * 0.35 : 0)); }
    for (let i = n - 1; i >= 0; i--) { const u = i / n; ctx.quadraticCurveTo(len * (u + 0.5 / n), wid * Math.sin((u + 0.5 / n) * Math.PI) * 0.6, len * u, wid * Math.sin(u * Math.PI) + (i > 0 ? wid * 0.35 : 0)); }
    ctx.closePath();
  }
  function drawHolly(t, fx) {
    ctx.save(); ctx.lineJoin = 'round';
    const n = 13, arc = (u) => [-0.46 + 0.92 * u, 0.05 - 0.17 * Math.sin(Math.PI * u)];
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n, [x, y] = arc(u), ang = (u - 0.5) * 1.1 + (k % 2 ? -0.9 : 0.9) - Math.PI / 2 + Math.PI / 2 * (k % 2 ? 1 : -1) * 0.3;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang + (k % 2 ? 0 : Math.PI) + Math.sin(t * 1.5 + k) * 0.04);
      hollyLeaf(0.19, 0.05);
      const g = ctx.createLinearGradient(0, -0.04, 0, 0.04); g.addColorStop(0, '#2f8a45'); g.addColorStop(1, '#0d4220');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#082c14'; ctx.lineWidth = 0.005; ctx.stroke();
      ctx.strokeStyle = 'rgba(190,240,180,0.55)'; ctx.lineWidth = 0.005; ctx.beginPath(); ctx.moveTo(0.01, 0); ctx.lineTo(0.17, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(0.08, -0.018, 0.045, 0.01, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    const clusters = [0.1, 0.3, 0.5, 0.7, 0.9];
    clusters.forEach((u, c) => {
      const [x, y] = arc(u), pulse = 1 + fx.beat * 0.15 * (c % 2 ? 1 : 0.6);
      for (let j = 0; j < 3; j++) {
        const bx = x + (j - 1) * 0.026, by = y - 0.01 + (j === 1 ? -0.022 : 0), r = 0.022 * pulse;
        const g = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r);
        g.addColorStop(0, '#ff7a72'); g.addColorStop(0.5, '#d0141f'); g.addColorStop(1, '#6a0510');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + fx.beat * 0.4).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(bx - r * 0.35, by - r * 0.4, r * 0.25, 0, TAU); ctx.fill();
      }
      if (fx.beat > 0.7 && c % 2 === 0) glint(x, y - 0.03, 0.025 + fx.beat * 0.02, clamp(fx.beat, 0, 1));
    });
    ctx.restore();
  }

  function drawElf(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* pointed ears peeking out at the sides */
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1);
      const g = ctx.createLinearGradient(0.33, 0.2, 0.5, 0.05); g.addColorStop(0, '#e9b597'); g.addColorStop(1, '#f6cdb3');
      ctx.fillStyle = g; ctx.strokeStyle = '#b77e62'; ctx.lineWidth = 0.006;
      ctx.beginPath(); ctx.moveTo(0.34, 0.33); ctx.quadraticCurveTo(0.42, 0.28, 0.53, 0.04); ctx.quadraticCurveTo(0.42, 0.1, 0.34, 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,110,90,0.6)'; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(0.36, 0.27); ctx.quadraticCurveTo(0.42, 0.2, 0.48, 0.1); ctx.stroke();
      ctx.restore();
    }
    const b = bounce(fx.beat, 10), tx = -0.36 - b * 0.03, ty = -0.62 + b * 0.05;
    const g = ctx.createLinearGradient(-0.3, -0.6, 0.3, 0);
    g.addColorStop(0, '#5fc26a'); g.addColorStop(0.5, '#23863a'); g.addColorStop(1, '#0f4d22');
    ctx.fillStyle = g; ctx.strokeStyle = '#0a3417'; ctx.lineWidth = 0.008;
    ctx.beginPath(); ctx.moveTo(-0.34, -0.04);
    ctx.bezierCurveTo(-0.3, -0.3, -0.1, -0.5, 0.02, -0.6);
    ctx.quadraticCurveTo(-0.12, -0.7, tx, ty);
    ctx.quadraticCurveTo(-0.16, -0.62, -0.04, -0.5);
    ctx.bezierCurveTo(0.12, -0.38, 0.3, -0.25, 0.34, -0.04);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,255,200,0.3)'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.26, -0.12); ctx.quadraticCurveTo(-0.2, -0.34, -0.02, -0.5); ctx.stroke();
    /* striped cuff with zigzag points */
    ctx.save(); ctx.beginPath(); ctx.moveTo(-0.4, -0.08); ctx.quadraticCurveTo(0, -0.14, 0.4, -0.08);
    for (let i = 8; i >= 0; i--) { const x = -0.4 + 0.8 * i / 8; ctx.lineTo(x, (i % 2 ? 0.1 : 0.03) - Math.sin(i / 8 * Math.PI) * 0.03); }
    ctx.closePath(); ctx.fillStyle = '#c8202a'; ctx.fill(); ctx.strokeStyle = '#6e0a10'; ctx.stroke(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 0.03;
    for (let x = -0.5; x < 0.5; x += 0.09) { ctx.beginPath(); ctx.moveTo(x, -0.16); ctx.lineTo(x + 0.08, 0.12); ctx.stroke(); }
    ctx.restore();
    bell(tx, ty, 0.045, Math.sin(t * 3) * 0.2 + b * 0.7, t, fx);
    ctx.restore();
  }

  function snowflake(r, lw) {
    ctx.lineWidth = lw; ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6, c = Math.cos(a), s = Math.sin(a);
      ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r);
      for (const [d, l] of [[0.45, 0.32], [0.72, 0.22]]) {
        const px = c * r * d, py = s * r * d;
        for (const sg of [-1, 1]) { const a2 = a + sg * 0.75; ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a2) * r * l, py + Math.sin(a2) * r * l); }
      }
    }
    ctx.stroke();
  }
  function drawTiara(t, fx) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const band = (u) => [-0.42 + 0.84 * u, 0.06 - 0.12 * Math.sin(Math.PI * u)];
    ctx.strokeStyle = '#8b97ad'; ctx.lineWidth = 0.035; ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const [x, y] = band(i / 20); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 0.018; ctx.stroke();
    const flakes = [[0.14, 0.07, -0.4], [0.32, 0.1, -0.2], [0.5, 0.16, 0], [0.68, 0.1, 0.2], [0.86, 0.07, 0.4]];
    flakes.forEach(([u, r, tilt], k) => {
      const [x, y] = band(u), rr = r * (1 + fx.beat * 0.08), cy = y - rr * 0.9;
      ctx.save(); ctx.translate(x, cy); ctx.rotate(tilt * 0.3 + Math.sin(t * 0.8 + k) * 0.08 + fx.beat * 0.25 * (k % 2 ? 1 : -1));
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rr * 1.4);
      glow.addColorStop(0, 'rgba(190,225,255,' + (0.35 + fx.beat * 0.4).toFixed(2) + ')'); glow.addColorStop(1, 'rgba(190,225,255,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, rr * 1.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6f8fb8'; snowflake(rr, rr * 0.2);
      ctx.strokeStyle = '#f4f9ff'; snowflake(rr, rr * 0.1);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, rr * 0.12, 0, TAU); ctx.fill();
      const tw = clamp(0.5 + 0.5 * Math.sin(t * 3 + k * 1.7), 0, 1) * 0.6 + fx.beat * 0.5 + fx.sparkle * 0.4;
      if (tw > 0.6) glint(rr * 0.6, -rr * 0.6, rr * (0.4 + tw * 0.5), clamp(tw, 0, 1));
      ctx.restore();
    });
    ctx.restore();
  }

  function drawNose(t, fx) {
    const y = 0.3, r = 0.085 * (1 + fx.beat * 0.12 + L.bass * 0.05);
    ctx.save();
    const gr = r * (3 + fx.beat * 2);
    const glow = ctx.createRadialGradient(0, y, r * 0.5, 0, y, gr);
    glow.addColorStop(0, 'rgba(255,60,50,' + (0.45 + fx.beat * 0.4).toFixed(2) + ')'); glow.addColorStop(1, 'rgba(255,40,40,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, y, gr, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.35, y - r * 0.4, r * 0.08, 0, y, r);
    g.addColorStop(0, '#ffb3a8'); g.addColorStop(0.35, '#ee2a2a'); g.addColorStop(1, '#7a0610');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, y - r * 0.42, r * 0.22, r * 0.13, -0.5, 0, TAU); ctx.fill();
    if (fx.beat > 0.5) glint(r * 0.4, y - r * 0.5, r * (0.5 + fx.beat * 0.6), clamp(fx.beat, 0, 1));
    ctx.restore();
  }

  return {
    id: 'christmas', name: 'Christmas', emoji: '🎄',
    tagline: 'Holiday sing-along: snowy villages, twinkling trees and Santa hats.',
    fonts: { display: "'Mountains of Christmas', cursive", href: 'https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap' },
    fx: [
      { id: 'village', name: 'Snowy village', on: true, fn: fxVillage },
      { id: 'pines', name: 'Pine forest', on: true, fn: fxPines },
      { id: 'tree', name: 'Christmas tree', on: true, fn: fxTree },
      { id: 'aurora', name: 'Northern lights', on: false, fn: fxAurora },
      { id: 'pond', name: 'Frozen pond', on: false, fn: fxPond },
      { id: 'snow', name: 'Snowfall', on: true, fn: fxSnow, overlay: true },
      { id: 'garland', name: 'String lights', on: false, fn: fxGarland, overlay: true }
    ],
    order: ['aurora', 'village', 'pines', 'pond', 'tree', 'garland', 'snow'],
    backdrop,
    onTheme: () => { built = false; },
    onBeat,
    presets: [
      { id: 'silent', name: 'Silent Night', dark: true, hue: 226, tint: 34, accent: { h: 46, s: 85, l: 64 }, stops: [[222, 55], [46, 80], [356, 62]], effects: ['village', 'pines', 'tree', 'snow'] },
      { id: 'cabin', name: 'Cozy Cabin', dark: true, hue: 18, tint: 38, accent: { h: 30, s: 90, l: 62 }, stops: [[20, 70], [40, 85], [352, 65]], effects: ['village', 'pines', 'tree', 'garland', 'snow'] },
      { id: 'northern', name: 'Northern Lights', dark: true, hue: 175, tint: 30, accent: { h: 160, s: 70, l: 60 }, stops: [[160, 60], [190, 55], [285, 50]], effects: ['aurora', 'pines', 'pond', 'snow'] },
      { id: 'candy', name: 'Candy Cane', dark: false, hue: 352, tint: 40, accent: { h: 352, s: 72, l: 44 }, stops: [[354, 72], [140, 45], [44, 75]], effects: ['village', 'tree', 'garland', 'snow'] },
      { id: 'snowday', name: 'Snow Day', dark: false, hue: 205, tint: 30, accent: { h: 210, s: 55, l: 40 }, stops: [[205, 45], [190, 35], [355, 55]], effects: ['village', 'pines', 'pond', 'snow'] },
      { id: 'evergreen', name: 'Evergreen Morning', dark: false, hue: 140, tint: 28, accent: { h: 150, s: 50, l: 30 }, stops: [[150, 40], [42, 70], [356, 60]], effects: ['pines', 'tree', 'pond', 'garland', 'snow'] }
    ],
    defaultTheme: 'silent',
    pickPreset: (r) => {
      const e = r.energy || 0.08, bpm = r.bpm || 100, br = r.bright || 0.07;
      if (e > 0.12 && bpm >= 120) return 'candy';
      if (e > 0.11) return 'cabin';
      if (bpm < 85 && e < 0.07) return 'silent';
      if (br > 0.09) return 'snowday';
      if (bpm < 100) return 'northern';
      return 'evergreen';
    },
    palettes: {
      cranberry: ['Cranberry', [[350, 70], [10, 60], [40, 65]]],
      evergreen: ['Evergreen', [[150, 45], [120, 35], [45, 60]]],
      icy: ['Icy blue', [[200, 50], [220, 40], [185, 35]]],
      gold: ['Gold and red', [[44, 80], [356, 70]]],
      candle: ['Candlelight', [[30, 80], [42, 85], [18, 60]]]
    },
    acc: {
      'christmas-santa': { name: 'Santa hat', anchor: 'top', wMul: 1.45, mx: 0.5, my: 0.28, msize: 0.31, draw: drawSanta },
      'christmas-antlers': { name: 'Reindeer antlers with a bell', anchor: 'crown', wMul: 1.5, mx: 0.5, my: 0.26, msize: 0.31, draw: drawAntlers },
      'christmas-holly': { name: 'Holly crown', anchor: 'crown', wMul: 1.3, mx: 0.5, my: 0.26, msize: 0.27, draw: drawHolly },
      'christmas-elf': { name: 'Elf hat and ears', anchor: 'top', wMul: 1.4, mx: 0.5, my: 0.28, msize: 0.3, draw: drawElf },
      'christmas-tiara': { name: 'Snowflake tiara', anchor: 'crown', wMul: 1.2, mx: 0.5, my: 0.26, msize: 0.25, draw: drawTiara },
      'christmas-nose': { name: 'Glowing red nose', anchor: 'eyes', wMul: 1.0, mx: 0.5, my: 0.4, msize: 0.2, draw: drawNose }
    },
    fallback: ['christmas-santa', 'christmas-antlers', 'christmas-holly', 'christmas-tiara', 'christmas-elf', 'christmas-nose'],
    match: [
      [/rudolph|red[- ]nosed?|shiny nose|nose so bright/i, 'christmas-nose'],
      [/santa|claus|ho[, ]+ho|chimney|sleigh|stocking|naughty|north pole/i, 'christmas-santa'],
      [/reindeer|antler|dasher|dancer|prancer|vixen|comet|cupid|donner|blitzen|jingle|bells?\b|sleigh ride/i, 'christmas-antlers'],
      [/holly|mistletoe|deck the halls|ivy|wreath|under the mistletoe|kiss/i, 'christmas-holly'],
      [/elf|elves|workshop|toys?\b|presents?|gifts?|wrapp/i, 'christmas-elf'],
      [/snow|white christmas|frost|winter|wonderland|ice|flake|cold outside|let it snow/i, 'christmas-tiara'],
      [/christmas|xmas|holiday|merry|noel|tree|silent night|o holy/i, 'christmas-santa']
    ],
    extras: { light: ['candy cane striped scarf', 'gingerbread cookie earrings', 'red plaid bow headband'], dark: ['glowing gold star halo', 'crown of tiny candles', 'icy blue light-up wreath'] },
    lib: [
      ["yXQViqx6GMY","All I Want for Christmas Is You","Mariah Carey","Mariah_Carey_-_All_I_Want_For_Christmas_Is_You_Official_Video","hit"],
      ["TFsZy9t-qDc","Rockin' Around the Christmas Tree","Brenda Lee","Brenda_Lee_-_Rockin_Around_The_Christmas_Tree_Official_Music_Video","hit"],
      ["ZnDmmiiFSUU","Jingle Bell Rock","Bobby Helms","Bobby_Helms_-_Jingle_Bell_Rock_Official_Video","hit"],
      ["E8gmARGvPlI","Last Christmas","Wham!","Wham_-_Last_Christmas_Official_Video","hit"],
      ["QJ5DOWPGxwg","It's Beginning to Look a Lot Like Christmas","Michael Bublé","Michael_Buble_-_It_s_Beginning_To_Look_A_Lot_Like_Christmas_Official_Audio_H","hit"],
      ["cbZTfrhcamA","It's the Most Wonderful Time of the Year","Andy Williams","Andy_Williams_-_It_s_the_Most_Wonderful_Time_of_the_Year_Official_Music_Video","hit"],
      ["e_AMTbO50vU","A Holly Jolly Christmas","Burl Ives","Burl_Ives_-_A_Holly_Jolly_Christmas_Official_Video","hit"],
      ["EM2Fnp_qnE8","Underneath the Tree","Kelly Clarkson","Kelly_Clarkson_-_Underneath_the_Tree_Official_Video","hit"],
      ["94Ye-3C1FC8","Wonderful Christmastime","Paul McCartney","Paul_McCartney_-_Wonderful_Christmastime","hit"],
      ["v5ryZdpEHqM","White Christmas","Bing Crosby","White_Christmas_Official_Video","hit"],
      ["DkXIJe8CaIc","Sleigh Ride","The Ronettes","The_Ronettes_-_Sleigh_Ride_Official_Music_Video","hit"],
      ["vf4ZXBzbAio","Christmas (Baby Please Come Home)","Darlene Love","Darlene_Love_-_Christmas_Baby_Please_Come_Home_Official_Music_Video","hit"],
      ["YiadNVhaGwk","Run Rudolph Run","Chuck Berry","Chuck_Berry_-_Run_Rudolph_Run_Official_Video","hit"],
      ["LUjn3RpkcKY","Mistletoe","Justin Bieber","Justin_Bieber_-_Mistletoe_Official_Music_Video","hit"]
    ],
    media: 'media/christmas/'
  };
});
