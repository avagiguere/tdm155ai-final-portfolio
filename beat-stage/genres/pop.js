/* Beat Stage genre: Pop. A modern arena / music-video set:
   painted sky or arena, city skyline, LED video wall, truss stage, moving-head beams with haze,
   a backlit crowd with phone lights, and confetti cannons. Static layers are cached per theme. */
(window.BEAT_GENRES = window.BEAT_GENRES || []).push(function (api) {
  const { ctx, W, H, HOR, TAU, L, hs, hash1, clamp, glint } = api;
  const hueLerp = api.hueLerp || ((a, b, f) => a + (b - a) * f);
  const fxOn = (id) => (api.fxOn ? api.fxOn(id) : true);
  const lerp = (a, b, f) => a + (b - a) * f;
  const inten = () => { const v = api.I; return typeof v === 'number' && isFinite(v) ? v : 1; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const rnd = Math.random;

  /* ---------- layout ---------- */
  const LW = 142, LH = 66;                                   // LED wall resolution (4 px per LED)
  const WALL = { x: 356, y: 110, w: LW * 4, h: LH * 4 };
  const DK = { back: 392, front: 448, lip: 470, bx0: 196, bx1: 1084, fx0: 112, fx1: 1168 };
  const TY = 50;                                             // top truss
  const RIG = Array.from({ length: 10 }, (_, i) => 236 + i * (808 / 9));
  const SUN = { x: 640, y: HOR - 46 };
  const SKY_H = 340, SKY_BASE = HOR + 12;

  /* ---------- theme ---------- */
  let P = null, kStops = null, kDark = null;
  function hueDist(a, b) { return Math.abs(((((a - b) % 360) + 540) % 360) - 180); }
  function makeP() {
    const st = (api.stops && api.stops.length) ? api.stops : [[325, 85], [215, 85], [275, 70]];
    const n = st.length, g = (i) => st[i % n];
    let warm = null, wd = 999, cool = null, cd = 999;
    for (const s of st) {
      const d1 = hueDist(s[0], 22); if (d1 < wd) { wd = d1; warm = s[0]; }
      const d2 = hueDist(s[0], 225); if (d2 < cd) { cd = d2; cool = s[0]; }
    }
    return {
      dark: !!api.dark, a: g(0)[0], b: g(1)[0], c: g(2)[0],
      sa: clamp(g(0)[1], 35, 95), sb: clamp(g(1)[1], 35, 95), sc: clamp(g(2)[1], 35, 95),
      warm: wd < 95 ? warm : 26, cool: cd < 80 ? cool : 222
    };
  }
  function ensure(force) {
    const st = api.stops, d = !!api.dark;
    if (!force && P && st === kStops && d === kDark) return;
    kStops = st; kDark = d;
    P = makeP();
    buildGlows(); buildBack(); buildSky(); buildStage(); buildBeams(); buildCrowd(); buildConfettiColours();
  }

  /* ---------- soft glow sprites ---------- */
  function glowSprite(h, s, l) {
    const c = mk(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, hs(h, s, l, 1)); gr.addColorStop(0.18, hs(h, s, l, 0.55)); gr.addColorStop(0.5, hs(h, s, l, 0.14)); gr.addColorStop(1, hs(h, s, l, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
  }
  const GW = glowSprite(220, 40, 96), GPHONE = glowSprite(205, 70, 85);
  let GA = GW, GB = GW, GC = GW, GWARM = GW;
  function buildGlows() { GA = glowSprite(P.a, P.sa, 62); GB = glowSprite(P.b, P.sb, 62); GC = glowSprite(P.c, P.sc, 64); GWARM = glowSprite(P.warm + 10, 95, 78); }
  const GLOWS = () => [GA, GB, GC];
  function spr(img, x, y, w, h, a) { if (a <= 0.003) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, x - w / 2, y - h / 2, w, h); }

  /* ---------- backdrop: arena, open night, or golden-hour sky ---------- */
  const BK = { arena: mk(W, H), open: mk(W, H), day: mk(W, H) };
  function hazeBlobs(g, n, seed, y0, y1, h, s, l, amax) {
    for (let i = 0; i < n; i++) {
      const x = hash1(i, seed) * W, y = lerp(y0, y1, hash1(i, seed + 1)), r = 50 + hash1(i, seed + 2) * 170;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, hs(h, s, l, amax * (0.3 + hash1(i, seed + 3) * 0.7))); gr.addColorStop(1, hs(h, s, l, 0));
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function stands(g) {
    for (const side of [0, 1]) {
      const X = (x) => side ? W - x : x;
      g.beginPath(); g.moveTo(X(0), 140); g.lineTo(X(330), 282); g.lineTo(X(330), 412); g.lineTo(X(0), 520); g.closePath();
      const gr = g.createLinearGradient(0, 140, 0, 520); gr.addColorStop(0, hs(P.a, 35, 10)); gr.addColorStop(1, hs(P.a, 35, 4));
      g.fillStyle = gr; g.fill();
      g.strokeStyle = hs(P.b, 45, 24, 0.3); g.lineWidth = 1;
      for (let r = 1; r < 10; r++) { const u = r / 10; g.beginPath(); g.moveTo(X(0), lerp(140, 520, u)); g.lineTo(X(330), lerp(282, 412, u)); g.stroke(); }
      for (let i = 0; i < 700; i++) {
        const s = hash1(i, 11 + side), u = hash1(i, 13 + side), x = s * 330, y = lerp(lerp(140, 520, u), lerp(282, 412, u), s);
        const k = hash1(i, 17 + side), a = 0.1 + Math.pow(hash1(i, 19 + side), 3) * 0.75, rr = 0.7 + (1 - s * 0.6) * 1.3;
        g.fillStyle = k < 0.55 ? hs(P.a, 30, 32, a * 0.6) : k < 0.82 ? hs(P.b, 75, 66, a) : 'rgba(230,238,255,' + a.toFixed(2) + ')';
        g.fillRect(X(x) - rr / 2, y - rr, rr, rr * 1.5);
      }
    }
  }
  function nightSky(g, top, mid, hor) {
    const gr = g.createLinearGradient(0, 0, 0, HOR);
    gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, hor);
    g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 1);
  }
  function groundDark(g) {
    const gr = g.createLinearGradient(0, HOR, 0, H);
    gr.addColorStop(0, hs(P.a, 35, 9)); gr.addColorStop(1, hs(P.a, 35, 3));
    g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);
  }
  function buildBack() {
    if (P.dark) {
      /* indoor arena */
      let g = BK.arena.getContext('2d');
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      nightSky(g, hs(P.a, 45, 3), hs(P.a, 50, 8), hs(P.b, 50, 15)); groundDark(g);
      g.globalCompositeOperation = 'lighter';
      let gr = g.createRadialGradient(640, 280, 0, 640, 280, 620);
      gr.addColorStop(0, hs(P.b, 80, 34, 0.42)); gr.addColorStop(0.45, hs(P.a, 80, 22, 0.16)); gr.addColorStop(1, hs(P.a, 80, 20, 0));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      hazeBlobs(g, 50, 7, 40, HOR + 40, P.c, 40, 55, 0.05);
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = hs(P.a, 25, 22, 0.35); g.lineWidth = 1.5;
      for (let i = 0; i <= 16; i++) { const x = i * W / 16; g.beginPath(); g.moveTo(x, -2); g.lineTo(640 + (x - 640) * 0.62, 40); g.stroke(); }
      g.beginPath(); g.moveTo(0, 24); g.lineTo(W, 24); g.moveTo(244, 40); g.lineTo(1036, 40); g.stroke();
      stands(g);
      /* open-air night */
      g = BK.open.getContext('2d');
      nightSky(g, hs(P.a, 50, 4), hs(P.a, 45, 10), hs(P.b, 55, 22)); groundDark(g);
      for (let i = 0; i < 220; i++) {
        const x = hash1(i, 61) * W, y = Math.pow(hash1(i, 62), 1.7) * HOR * 0.8, r = 0.4 + hash1(i, 63) * 1.1;
        g.fillStyle = 'rgba(255,250,255,' + (0.15 + hash1(i, 64) * 0.6 * (1 - y / HOR)).toFixed(2) + ')';
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      g.globalCompositeOperation = 'lighter';
      gr = g.createRadialGradient(640, HOR, 0, 640, HOR, 700);
      gr.addColorStop(0, hs(P.b, 80, 40, 0.38)); gr.addColorStop(0.5, hs(P.a, 80, 26, 0.14)); gr.addColorStop(1, hs(P.a, 80, 20, 0));
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      hazeBlobs(g, 30, 19, HOR * 0.4, HOR + 30, P.b, 50, 50, 0.05);
      g.globalCompositeOperation = 'source-over';
    } else {
      const g = BK.day.getContext('2d');
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      let gr = g.createLinearGradient(0, 0, 0, HOR);
      gr.addColorStop(0, hs(P.cool, 50, 58)); gr.addColorStop(0.42, hs(hueLerp(P.cool, P.warm, 0.55), 42, 74));
      gr.addColorStop(0.8, hs(P.warm, 82, 80)); gr.addColorStop(1, hs(P.warm + 12, 95, 86));
      g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 1);
      /* sun bloom */
      gr = g.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, 560);
      gr.addColorStop(0, hs(P.warm + 22, 100, 94, 0.95)); gr.addColorStop(0.1, hs(P.warm + 12, 95, 82, 0.6)); gr.addColorStop(0.4, hs(P.warm, 90, 76, 0.2)); gr.addColorStop(1, hs(P.warm, 90, 76, 0));
      g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 1);
      /* clouds lit from below */
      const cl = mk(W, HOR), cg = cl.getContext('2d'), imgs = api.CLOUD_IMG || [];
      if (imgs.length) {
        for (let i = 0; i < 9; i++) {
          const im = imgs[i % imgs.length], y = 20 + hash1(i, 81) * HOR * 0.5, s = 0.7 + (1 - y / (HOR * 0.6)) * 0.9;
          cg.globalAlpha = 0.85; cg.drawImage(im, hash1(i, 80) * (W + 300) - 300, y - 60 * s, (im.width || 420) * s, (im.height || 160) * s);
        }
        cg.globalAlpha = 1; cg.globalCompositeOperation = 'source-atop';
        const tg = cg.createLinearGradient(0, 0, 0, HOR);
        tg.addColorStop(0, hs(P.cool + 20, 40, 90)); tg.addColorStop(0.5, hs(hueLerp(P.cool, P.warm, 0.7), 70, 84)); tg.addColorStop(1, hs(P.warm, 90, 80));
        cg.fillStyle = tg; cg.fillRect(0, 0, W, HOR);
        g.globalAlpha = 0.7; g.drawImage(cl, 0, 0); g.globalAlpha = 1;
      }
      g.fillStyle = hs(P.warm + 28, 100, 96); g.beginPath(); g.arc(SUN.x, SUN.y, 30, 0, TAU); g.fill();
      /* plaza / ground */
      gr = g.createLinearGradient(0, HOR, 0, H);
      gr.addColorStop(0, hs(hueLerp(P.a, P.warm, 0.4), 30, 52)); gr.addColorStop(0.3, hs(P.a, 26, 38)); gr.addColorStop(1, hs(P.a, 30, 22));
      g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);
      gr = g.createRadialGradient(SUN.x, HOR, 0, SUN.x, HOR, 640);
      gr.addColorStop(0, hs(P.warm + 10, 95, 80, 0.5)); gr.addColorStop(1, hs(P.warm, 95, 80, 0));
      g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);
    }
  }
  const TWINK = Array.from({ length: 70 }, (_, i) => {
    const side = i % 2, s = hash1(i, 91), u = hash1(i, 92);
    const x = s * 330, y = lerp(lerp(140, 520, u), lerp(282, 412, u), s);
    return { x: side ? W - x : x, y, p: hash1(i, 93) * TAU, f: 1 + hash1(i, 94) * 3 };
  });
  let tNow = 0;
  function backdrop(t, dt) {
    ensure(); tNow = t;
    const k = inten();
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (P.dark) {
      const arena = !fxOn('skyline');
      ctx.drawImage(arena ? BK.arena : BK.open, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      if (arena) {
        ctx.fillStyle = 'rgb(225,235,255)';
        for (const s of TWINK) {
          const a = clamp(0.5 + 0.5 * Math.sin(t * s.f + s.p), 0, 1) * (0.35 + L.treble * 0.6);
          ctx.globalAlpha = a; ctx.fillRect(s.x - 1, s.y - 1.5, 2, 2.5);
        }
      }
      spr(GB, 640, 300, 1300, 700, (0.12 + L.bass * 0.22 * k));
    } else {
      ctx.drawImage(BK.day, 0, 0);
      ctx.globalCompositeOperation = 'screen';
      spr(GWARM, SUN.x, SUN.y, 420 + L.bass * 160 * k, 420 + L.bass * 160 * k, 0.35 + L.bass * 0.3 * k);
    }
    ctx.restore();
  }

  /* ---------- skyline ---------- */
  const SKY = mk(W, SKY_H);
  const TOWERS = [];                     // antenna tips and billboards for per-frame lights
  function building(g, x, w, h, fill, rimCol, win, seed, base) {
    const top = base - h, kind = hash1(seed, 3);
    g.fillStyle = fill; g.beginPath();
    g.rect(x, top, w, h);
    if (kind < 0.18) { g.rect(x + w * 0.2, top - h * 0.12, w * 0.6, h * 0.12 + 1); g.rect(x + w * 0.35, top - h * 0.2, w * 0.3, h * 0.08 + 1); }
    else if (kind < 0.32) { g.moveTo(x, top + 1); g.lineTo(x + w / 2, top - Math.min(w * 0.6, 30)); g.lineTo(x + w, top + 1); }
    else if (kind < 0.45) { g.moveTo(x, top + 1); g.lineTo(x + w, top - Math.min(w * 0.35, 16)); g.lineTo(x + w, top + 1); }
    else if (kind < 0.6) { g.rect(x + w * 0.15, top - 8, w * 0.3, 9); }
    g.fill();
    if (kind < 0.32 || hash1(seed, 4) > 0.85) {
      const ax = x + w / 2, ay = top - (kind < 0.18 ? h * 0.2 : kind < 0.32 ? Math.min(w * 0.6, 30) : 8);
      g.strokeStyle = fill; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay + 1); g.lineTo(ax, ay - 14 - hash1(seed, 5) * 16); g.stroke();
      if (h > 120) TOWERS.push({ x: ax, y: SKY_BASE - SKY_H + ay - 14 - hash1(seed, 5) * 16, p: hash1(seed, 6) * TAU });
    }
    if (rimCol) {
      const sunSide = x + w / 2 < SUN.x ? 1 : 0;
      g.fillStyle = rimCol; g.fillRect(sunSide ? x + w - 2 : x, top, 2, h);
    }
    if (win) {
      const lit = 0.25 + hash1(seed, 7) * 0.45;
      for (let yy = top + 6; yy < base - 6; yy += 7) {
        for (let xx = x + 3; xx < x + w - 4; xx += 6) {
          const q = hash1(xx * 0.37 + yy * 1.7, seed);
          if (q < lit) { g.fillStyle = win(q / lit); g.fillRect(xx, yy, 2.5, 3.5); }
        }
      }
    }
  }
  function buildSky() {
    const g = SKY.getContext('2d'), base = SKY_H, d = P.dark;
    g.clearRect(0, 0, W, SKY_H); TOWERS.length = 0;
    /* far layer */
    let x = -20, i = 0;
    const farFill = d ? hs(P.a, 30, 13) : hs(hueLerp(P.cool, P.warm, 0.35), 24, 64);
    while (x < W + 20) {
      const w = 26 + hash1(i, 31) * 44, edge = Math.abs(x + w / 2 - 640) / 640;
      const h = 60 + Math.pow(hash1(i, 32), 1.4) * 150 * (0.55 + edge * 0.6);
      building(g, x, w, h, farFill, null, d ? ((q) => hs(45, 60, 62, 0.25 + q * 0.3)) : null, i + 100, base - 6);
      x += w + hash1(i, 33) * 4; i++;
    }
    /* haze between layers */
    let gr = g.createLinearGradient(0, base - 160, 0, base);
    gr.addColorStop(0, d ? hs(P.b, 50, 25, 0) : hs(P.warm, 80, 84, 0)); gr.addColorStop(1, d ? hs(P.b, 55, 26, 0.75) : hs(P.warm, 85, 84, 0.8));
    g.fillStyle = gr; g.fillRect(0, base - 160, W, 160);
    /* landmark towers on either side of the stage */
    const nearFill = d ? hs(P.a, 35, 6) : hs(hueLerp(P.a, P.cool, 0.5), 26, 34);
    const rim = d ? hs(P.b, 80, 55, 0.55) : hs(P.warm + 8, 95, 76, 0.8);
    const winN = d ? ((q) => hs(q < 0.5 ? 42 : P.b, q < 0.5 ? 80 : 70, 70, 0.5 + q * 0.45)) : ((q) => hs(P.warm, 70, 86, 0.25 + q * 0.3));
    building(g, 92, 52, 250, nearFill, rim, winN, 7, base);
    building(g, 1140, 58, 220, nearFill, rim, winN, 3, base);
    /* near layer */
    x = -10; i = 0;
    while (x < W + 10) {
      const w = 34 + hash1(i, 41) * 60, edge = Math.abs(x + w / 2 - 640) / 640;
      const h = 30 + Math.pow(hash1(i, 42), 1.6) * 120 * (0.5 + edge * 0.7);
      building(g, x, w, h, nearFill, rim, winN, i + 300, base);
      x += w + 2 + hash1(i, 43) * 10; i++;
    }
    /* street glow at the base */
    gr = g.createLinearGradient(0, base - 30, 0, base);
    gr.addColorStop(0, d ? hs(P.a, 80, 40, 0) : hs(P.warm, 80, 70, 0)); gr.addColorStop(1, d ? hs(P.a, 80, 45, 0.5) : hs(P.warm, 80, 70, 0.35));
    g.fillStyle = gr; g.fillRect(0, base - 30, W, 30);
  }
  const BILL = [{ x: 30, y: SKY_BASE - 96, w: 46, h: 28 }, { x: 1206, y: SKY_BASE - 110, w: 50, h: 26 }];
  function fxSkyline(t) {
    ensure();
    const k = inten(), d = P.dark;
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(SKY, 0, SKY_BASE - SKY_H);
    /* billboards pulsing with the bass */
    BILL.forEach((b, j) => {
      const hgl = j ? P.b : P.a, pulse = 0.55 + L.bass * 0.45 * k;
      ctx.fillStyle = hs(hgl, 90, d ? 30 + pulse * 30 : 45 + pulse * 15); ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = hs(hgl + 40, 90, 80, 0.8); ctx.fillRect(b.x + 4, b.y + b.h * 0.35 + Math.sin(t * 2 + j) * 3, b.w - 8, 3);
      ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
      spr(j ? GB : GA, b.x + b.w / 2, b.y + b.h / 2, b.w * 3, b.h * 4, (d ? 0.4 : 0.2) * pulse);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    });
    /* aircraft warning lights blink on the beat */
    ctx.globalCompositeOperation = 'lighter';
    for (const tw of TOWERS) {
      const on = clamp(L.beat * 1.2 + (Math.sin(t * 2 + tw.p) > 0.6 ? 0.5 : 0), 0, 1);
      ctx.globalAlpha = 0.5 + on * 0.5; ctx.fillStyle = '#ff4a5a'; ctx.fillRect(tw.x - 1.5, tw.y - 1.5, 3, 3);
      spr(GWARM, tw.x, tw.y, 26, 26, on * 0.7);
    }
    ctx.restore();
  }

  /* ---------- LED video wall ---------- */
  const LED = mk(LW, LH), lg = LED.getContext('2d');
  const MASK = mk(WALL.w, WALL.h);
  (() => {
    const g = MASK.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let x = 0; x < WALL.w; x += 4) g.fillRect(x + 3, 0, 1, WALL.h);
    for (let y = 0; y < WALL.h; y += 4) g.fillRect(0, y + 3, WALL.w, 1);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let x = 48; x < WALL.w; x += 48) g.fillRect(x - 1, 0, 2, WALL.h);
    for (let y = 66; y < WALL.h; y += 66) g.fillRect(0, y - 1, WALL.w, 2);
    const gl = g.createLinearGradient(0, 0, WALL.w * 0.6, WALL.h);
    gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, WALL.w, WALL.h);
  })();
  let wallMode = 0, wallFlash = 0;
  /* feathered copy of the wall used for the light it throws into the haze */
  const SPILL = mk(48, 24), sg = SPILL.getContext('2d'), SPILL_MASK = mk(48, 24);
  (() => {
    const g = SPILL_MASK.getContext('2d');
    g.save(); g.scale(1, 0.5);
    const gr = g.createRadialGradient(24, 24, 4, 24, 24, 24);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48); g.restore();
  })();
  function heartPath(g, cx, cy, s) {
    g.moveTo(cx, cy + s * 0.8);
    g.bezierCurveTo(cx - s * 1.25, cy + s * 0.05, cx - s * 0.85, cy - s * 0.95, cx, cy - s * 0.35);
    g.bezierCurveTo(cx + s * 0.85, cy - s * 0.95, cx + s * 1.25, cy + s * 0.05, cx, cy + s * 0.8);
  }
  function starPath(g, cx, cy, R, r, rot) {
    for (let i = 0; i < 10; i++) {
      const a = rot + i * Math.PI / 5, rr = i % 2 ? r : R;
      if (i) g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
  }
  function bin(k, n) { const f = api.freq; if (!f || !f.length) return 0.3; const i = Math.min(f.length - 1, 2 + Math.floor(Math.pow(k / n, 1.6) * Math.min(180, f.length - 3))); return f[i] / 255; }
  function renderLED(t) {
    const g = lg, b = L.bass, k = inten(), cx = LW / 2, cy = LH / 2;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const bg = g.createLinearGradient(0, 0, 0, LH);
    bg.addColorStop(0, hs(P.a, 80, 9)); bg.addColorStop(1, hs(P.b, 80, 18 + b * 8 * k));
    g.fillStyle = bg; g.fillRect(0, 0, LW, LH);
    const m = wallMode % 4;
    if (m === 0) {
      /* a glowing sun with a mirrored spectrum city in front of it */
      const r = 20 + b * 8 * k, sg = g.createRadialGradient(cx, cy + 6, 0, cx, cy + 6, r * 1.8);
      sg.addColorStop(0, hs(P.warm + 20, 100, 80)); sg.addColorStop(0.5, hs(P.a, 95, 58, 0.9)); sg.addColorStop(1, hs(P.a, 95, 50, 0));
      g.fillStyle = sg; g.fillRect(0, 0, LW, LH);
      g.fillStyle = hs(P.a, 50, 8, 0.6); for (let y = cy + 2; y < cy + 30; y += 4) g.fillRect(cx - 40, y, 80, 1 + (y - cy) / 12);
      const n = 22;
      for (let j = 0; j < n; j++) {
        const v = bin(j, n), hgt = Math.max(1, v * v * LH * 0.9), w = 2.2;
        g.fillStyle = hs(hueLerp(P.b, P.c, j / n), 90, 50 + v * 22);
        const xr = cx + 1 + j * 3.1, xl = cx - 1 - j * 3.1 - w;
        g.fillRect(xr, LH - hgt, w, hgt); g.fillRect(xl, LH - hgt, w, hgt);
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(xr, LH - hgt - 2, w, 1); g.fillRect(xl, LH - hgt - 2, w, 1);
      }
    } else if (m === 1) {
      /* rotating rays behind a beating heart */
      g.save(); g.translate(cx, cy); g.rotate(t * 0.35);
      for (let j = 0; j < 16; j++) {
        g.fillStyle = j % 2 ? hs(P.a, 90, 42, 0.7) : hs(P.b, 90, 48, 0.6);
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 100, j * TAU / 16, (j + 0.55) * TAU / 16); g.closePath(); g.fill();
      }
      g.restore();
      const s = 17 * (1 + b * 0.3 * k + L.beat * 0.12);
      const hg = g.createLinearGradient(0, cy - s, 0, cy + s);
      hg.addColorStop(0, hs(P.a + 10, 100, 72)); hg.addColorStop(1, hs(P.a - 10, 95, 45));
      g.beginPath(); heartPath(g, cx, cy, s); g.fillStyle = hg; g.fill();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(cx - s * 0.45, cy - s * 0.3, s * 0.18, s * 0.1, -0.6, 0, TAU); g.fill();
    } else if (m === 2) {
      /* tunnel of rings racing outwards */
      for (let j = 0; j < 10; j++) {
        const r = ((t * 16 * (1 + b * 0.8) + j * 9) % 90);
        g.lineWidth = 1.2 + bin(j, 10) * 3.5; g.strokeStyle = hs(hueLerp(P.a, P.b, (j % 5) / 4), 95, 55 + bin(j, 10) * 25, clamp(r / 30, 0, 1));
        g.beginPath(); g.ellipse(cx, cy, r * 1.35, r * 0.72, 0, 0, TAU); g.stroke();
      }
      g.beginPath(); starPath(g, cx, cy, 9 + b * 5, 4 + b * 2, -Math.PI / 2 + t); g.fillStyle = '#fff'; g.fill();
    } else {
      /* moving chevrons and the live waveform */
      const off = (t * 30) % 24;
      for (let x = -48 + off; x < LW + 24; x += 24) {
        g.fillStyle = hs(P.a, 90, 46, 0.85); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 0); g.lineTo(x + 12 + 24, LH); g.lineTo(x + 24, LH); g.closePath(); g.fill();
      }
      const wv = api.wave; g.lineWidth = 2.2; g.strokeStyle = hs(P.c, 60, 88); g.beginPath();
      for (let x = 0; x <= LW; x += 2) {
        const v = wv && wv.length ? (wv[Math.floor(x / LW * (wv.length - 1))] - 128) / 128 : Math.sin(x * 0.2 + t * 4) * 0.3;
        const y = cy + v * LH * 0.45 * (0.6 + k * 0.6);
        if (x) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    if (wallFlash > 0.02) { g.fillStyle = 'rgba(255,255,255,' + (wallFlash * 0.22 * k).toFixed(3) + ')'; g.fillRect(0, 0, LW, LH); }
  }
  function fxWall(t, dt) {
    ensure();
    wallFlash = Math.max(0, wallFlash - dt * 4);
    renderLED(t);
    const d = P.dark;
    ctx.save(); ctx.globalAlpha = 1;
    /* light spilling off the wall into the haze */
    ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
    ctx.globalAlpha = clamp((d ? 0.6 : 0.36) * (0.7 + L.bass * 0.5), 0, 1);
    sg.globalCompositeOperation = 'copy'; sg.drawImage(LED, 0, 0, 48, 24);
    sg.globalCompositeOperation = 'destination-in'; sg.drawImage(SPILL_MASK, 0, 0);
    ctx.drawImage(SPILL, WALL.x - 170, WALL.y - 120, WALL.w + 340, WALL.h + 240);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (!fxOn('stage')) {
      ctx.fillStyle = d ? '#0a0a10' : hs(P.a, 12, 22);
      ctx.fillRect(WALL.x + 60, WALL.y + WALL.h, 14, HOR + 10 - WALL.y - WALL.h); ctx.fillRect(WALL.x + WALL.w - 74, WALL.y + WALL.h, 14, HOR + 10 - WALL.y - WALL.h);
    }
    ctx.fillStyle = d ? '#07070b' : hs(P.a, 12, 18);
    ctx.fillRect(WALL.x - 9, WALL.y - 9, WALL.w + 18, WALL.h + 18);
    ctx.strokeStyle = d ? hs(P.b, 30, 30, 0.6) : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(WALL.x - 8.5, WALL.y - 8.5, WALL.w + 17, WALL.h + 17);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LED, WALL.x, WALL.y, WALL.w, WALL.h);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(MASK, WALL.x, WALL.y);
    if (!d) { ctx.globalAlpha = 0.12; ctx.fillStyle = hs(P.warm, 80, 85); ctx.fillRect(WALL.x, WALL.y, WALL.w, WALL.h); }
    ctx.restore();
  }

  /* ---------- stage: deck, truss, line arrays, fixtures ---------- */
  const STG = mk(W, H);
  function deckPath(g) { g.beginPath(); g.moveTo(DK.bx0, DK.back); g.lineTo(DK.bx1, DK.back); g.lineTo(DK.fx1, DK.front); g.lineTo(DK.fx0, DK.front); g.closePath(); }
  function trussH(g, x0, x1, y, h, c1, c2) {
    g.strokeStyle = c1; g.lineWidth = 2.4; g.beginPath();
    g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x0, y + h); g.lineTo(x1, y + h);
    for (let x = x0; x < x1 - 1; x += h) { g.moveTo(x, y); g.lineTo(x + h / 2, y + h); g.lineTo(Math.min(x1, x + h), y); }
    g.stroke();
    g.strokeStyle = c2; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y + h + 1); g.lineTo(x1, y + h + 1); g.stroke();
  }
  function trussV(g, x, y0, y1, w, c1, c2) {
    g.strokeStyle = c1; g.lineWidth = 2.4; g.beginPath();
    g.moveTo(x, y0); g.lineTo(x, y1); g.moveTo(x + w, y0); g.lineTo(x + w, y1);
    for (let y = y0; y < y1 - 1; y += w) { g.moveTo(x, y); g.lineTo(x + w, y + w / 2); g.lineTo(x, Math.min(y1, y + w)); }
    g.stroke();
    g.strokeStyle = c2; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w + 1, y0); g.lineTo(x + w + 1, y1); g.stroke();
  }
  function rrect(g, x, y, w, h, r) {
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  }
  function lineArray(g, cx, side, d) {
    const metal = d ? hs(P.a, 10, 30) : hs(P.a, 8, 40);
    g.strokeStyle = metal; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 14, TY + 22); g.lineTo(cx - 14, 98); g.moveTo(cx + 14, TY + 22); g.lineTo(cx + 14, 98); g.stroke();
    let y = 100;
    for (let k = 0; k < 8; k++) {
      const ang = side * k * 0.006;
      g.save(); g.translate(cx - side * k * 0.4, y); g.rotate(ang);
      const gr = g.createLinearGradient(0, -12, 0, 12);
      gr.addColorStop(0, d ? '#24242c' : hs(P.a, 8, 30)); gr.addColorStop(1, d ? '#09090d' : hs(P.a, 10, 14));
      g.fillStyle = gr; g.beginPath(); rrect(g, -26, -11, 52, 22, 3); g.fill();
      g.fillStyle = d ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.35)'; g.fillRect(-22, -6, 44, 12);
      g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; g.beginPath();
      for (let x = -20; x < 22; x += 3) { g.moveTo(x, -5); g.lineTo(x, 5); }
      g.stroke();
      g.strokeStyle = d ? hs(P.b, 40, 50, 0.35) : 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(-25, -10.5); g.lineTo(25, -10.5); g.stroke();
      g.restore();
      y += 23.5;
    }
  }
  function buildStage() {
    const g = STG.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const c1 = d ? hs(P.a, 10, 26) : hs(P.a, 8, 34), c2 = d ? hs(P.b, 50, 62, 0.55) : 'rgba(255,250,240,0.6)';
    /* back riser under the wall */
    g.fillStyle = d ? '#060609' : hs(P.a, 14, 16); g.fillRect(WALL.x - 40, WALL.y + WALL.h + 8, WALL.w + 80, DK.back - WALL.y - WALL.h - 7);
    /* deck */
    deckPath(g);
    let gr = g.createLinearGradient(0, DK.back, 0, DK.front);
    gr.addColorStop(0, d ? hs(P.a, 25, 9) : hs(P.a, 14, 22)); gr.addColorStop(1, d ? hs(P.a, 25, 15) : hs(P.a, 14, 30));
    g.fillStyle = gr; g.fill();
    g.save(); deckPath(g); g.clip(); g.strokeStyle = d ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= 28; i++) { const u = i / 28; g.moveTo(lerp(DK.bx0, DK.bx1, u), DK.back); g.lineTo(lerp(DK.fx0, DK.fx1, u), DK.front); }
    g.stroke(); g.restore();
    /* front lip */
    gr = g.createLinearGradient(0, DK.front, 0, DK.lip);
    gr.addColorStop(0, d ? '#121218' : hs(P.a, 12, 16)); gr.addColorStop(1, d ? '#030305' : hs(P.a, 14, 9));
    g.fillStyle = gr; g.fillRect(DK.fx0, DK.front, DK.fx1 - DK.fx0, DK.lip - DK.front);
    /* floor wedges */
    for (const mx of [430, 560, 720, 850]) {
      g.fillStyle = d ? '#050507' : hs(P.a, 12, 12); g.beginPath(); g.moveTo(mx - 34, DK.front - 6); g.lineTo(mx + 34, DK.front - 6); g.lineTo(mx + 28, DK.front - 22); g.lineTo(mx - 28, DK.front - 22); g.closePath(); g.fill();
      g.fillStyle = d ? hs(P.b, 40, 40, 0.5) : 'rgba(255,255,255,0.25)'; g.fillRect(mx - 28, DK.front - 22, 56, 1.2);
    }
    /* towers and top truss */
    trussV(g, 160, TY, DK.front - 6, 22, c1, c2);
    trussV(g, W - 182, TY, DK.front - 6, 22, c1, c2);
    trussH(g, 150, W - 150, TY, 20, c1, c2);
    g.fillStyle = d ? '#0b0b10' : hs(P.a, 10, 20); g.fillRect(152, DK.front - 10, 38, 10); g.fillRect(W - 190, DK.front - 10, 38, 10);
    /* line arrays */
    lineArray(g, 318, -1, d); lineArray(g, W - 318, 1, d);
    /* fixture yokes */
    for (const x of RIG) {
      g.strokeStyle = d ? '#1c1c24' : hs(P.a, 8, 24); g.lineWidth = 3; g.beginPath();
      g.moveTo(x, TY + 20); g.lineTo(x, TY + 26); g.moveTo(x - 9, TY + 38); g.lineTo(x - 9, TY + 26); g.lineTo(x + 9, TY + 26); g.lineTo(x + 9, TY + 38); g.stroke();
    }
  }
  function fixtureHead(x, y, ang, hgl, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = P.dark ? '#15151c' : hs(P.a, 8, 22); ctx.beginPath(); rrect(ctx, -8, -8, 16, 18, 4); ctx.fill();
    ctx.fillStyle = hs(hgl, 60, 60 + a * 35, 0.5 + a * 0.5); ctx.beginPath(); ctx.ellipse(0, 10, 6.5, 2.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  let parFlash = 0;
  const FEST = [
    { x0: 182, x1: W - 182, y: TY + 34, sag: 70, n: 24 },
    { x0: 182, x1: W - 182, y: TY + 60, sag: 120, n: 28 },
    { x0: 182, x1: 640, y: TY + 110, sag: 60, n: 12 },
    { x0: 640, x1: W - 182, y: TY + 110, sag: 60, n: 12 }
  ];
  function fxStage(t, dt) {
    ensure();
    const d = P.dark, k = inten();
    parFlash = Math.max(0, parFlash - dt * 3);
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(STG, 0, 0);
    /* glossy reflection of the video wall in the deck */
    if (fxOn('wall')) {
      ctx.save(); deckPath(ctx); ctx.clip();
      ctx.globalCompositeOperation = d ? 'lighter' : 'screen'; ctx.globalAlpha = d ? 0.32 : 0.2;
      ctx.translate(0, DK.back); ctx.scale(1, -1);
      const hr = (DK.front - DK.back) * 2.2;
      ctx.drawImage(LED, 0, LH * 0.4, LW, LH * 0.6, WALL.x - 40, -hr, WALL.w + 80, hr);
      ctx.restore();
    }
    /* without the video wall, festoon lights hang across the open stage */
    if (!fxOn('wall')) {
      ctx.strokeStyle = d ? 'rgba(20,20,28,0.9)' : hs(P.a, 15, 22, 0.8); ctx.lineWidth = 1.2; ctx.beginPath();
      for (const f of FEST) { for (let j = 0; j <= 30; j++) { const u = j / 30, x = lerp(f.x0, f.x1, u), y = f.y + Math.sin(Math.PI * u) * f.sag; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
      ctx.stroke();
      for (const f of FEST) {
        for (let j = 1; j < f.n; j++) {
          const u = j / f.n, x = lerp(f.x0, f.x1, u), y = f.y + Math.sin(Math.PI * u) * f.sag + 4;
          const tw = 0.6 + 0.4 * Math.sin(t * 2.2 + j * 1.9 + f.y) + L.beat * 0.5 * k * ((j + beatN) % 3 === 0 ? 1 : 0.3);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          ctx.fillStyle = hs(P.warm + 18, 100, 70 + clamp(tw, 0, 1) * 25); ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
          spr(GWARM, x, y, 34 + tw * 14, 34 + tw * 14, clamp(tw, 0, 1) * (d ? 0.75 : 0.6));
        }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    /* LED strip along the stage edge, chasing */
    const n = 64, x0 = DK.fx0 + 6, x1 = DK.fx1 - 6;
    for (let i = 0; i < n; i++) {
      const u = i / n, ch = 0.5 + 0.5 * Math.sin(u * 22 - t * 5);
      ctx.fillStyle = hs(hueLerp(P.a, P.b, (Math.sin(u * 6 + t) + 1) / 2), 95, d ? 45 + ch * 25 + L.beat * 15 : 50 + ch * 15, 0.85);
      ctx.fillRect(lerp(x0, x1, u), DK.front + 1, (x1 - x0) / n - 2, 3);
    }
    ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
    spr(GA, 640, DK.front + 3, 1100, 40, (d ? 0.35 : 0.2) * (0.5 + L.bass * 0.5 * k));
    /* blinders along the truss, popping on beats */
    for (let i = 0; i < 12; i++) {
      const x = 196 + i * (888 / 11), a = 0.25 + parFlash * 0.75 * k;
      spr(i % 2 ? GWARM : GW, x, TY + 10, 34 + parFlash * 30, 34 + parFlash * 30, a * (d ? 0.9 : 0.5));
    }
    ctx.restore();
  }

  /* ---------- moving-head beams + haze ---------- */
  let BEAM = [], HAZE = null;
  const HZ = mk(1024, 220);
  (() => {
    const g = HZ.getContext('2d');
    for (let i = 0; i < 150; i++) {
      const x = hash1(i, 501) * 1024, y = 30 + hash1(i, 502) * 160, r = 24 + hash1(i, 503) * 80, a = 0.05 + hash1(i, 504) * 0.09;
      for (const ox of [-1024, 0, 1024]) {
        if (x + ox + r < 0 || x + ox - r > 1024) continue;
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x + ox - r, y - r, r * 2, r * 2);
      }
    }
  })();
  function beamSprite(h, s, l) {
    const c = mk(96, 640), g = c.getContext('2d');
    const cone = (wf, a) => {
      g.fillStyle = hs(h, s, l, a); g.beginPath();
      g.moveTo(48 - 3 * wf, 0); g.lineTo(48 + 3 * wf, 0); g.lineTo(48 + 48 * wf, 640); g.lineTo(48 - 48 * wf, 640); g.closePath(); g.fill();
    };
    cone(1, 0.12); cone(0.62, 0.16); cone(0.3, 0.26); cone(0.1, 0.4);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const u = hash1(i, 600 + h) - 0.5, w = 1 + hash1(i, 601) * 4;
      g.fillStyle = 'rgba(0,0,0,' + (0.1 + hash1(i, 602) * 0.25).toFixed(2) + ')';
      g.beginPath(); g.moveTo(48 + u * 4, 0); g.lineTo(48 + u * 4 + 0.5, 0); g.lineTo(48 + u * 96 + w, 640); g.lineTo(48 + u * 96 - w, 640); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'destination-in';
    const fade = g.createLinearGradient(0, 0, 0, 640);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.25, 'rgba(0,0,0,0.8)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade; g.fillRect(0, 0, 96, 640);
    return c;
  }
  function buildBeams() {
    const d = P.dark;
    BEAM = [beamSprite(P.a, P.sa, d ? 62 : 64), beamSprite(P.b, P.sb, d ? 62 : 64), beamSprite(P.c, P.sc, d ? 66 : 66), beamSprite(220, 30, 92)];
    HAZE = mk(1024, 220);
    const g = HAZE.getContext('2d');
    g.drawImage(HZ, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = d ? hs(P.b, 45, 70) : hs(P.warm, 60, 92); g.fillRect(0, 0, 1024, 220);
  }
  const bAng = RIG.map(() => 0);
  let beamPat = 0, strobe = 0, beatN = 0, lastBurst = -99;
  function beamTarget(i, t) {
    const n = RIG.length, c = (i - (n - 1) / 2) / ((n - 1) / 2), m = 0.6 + L.mid * 0.6;
    switch (beamPat % 4) {
      case 0: return c * 0.55 + Math.sin(t * 0.7) * 0.18 * m;
      case 1: return Math.sin(t * 1.1 + i * 0.7) * 0.55 * m;
      case 2: return (c < 0 ? -1 : 1) * (0.15 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.4))) * -1 + c * 0.1;
      default: {
        const tx = 640 + Math.sin(t * 0.8) * 320, ty = DK.front;
        return Math.atan2(-(tx - RIG[i]), ty - (TY + 40));
      }
    }
  }
  function fxBeams(t, dt) {
    ensure();
    const d = P.dark, k = inten(), stage = fxOn('stage'), sy = stage ? TY + 40 : -10;
    strobe = Math.max(0, strobe - dt);
    ctx.save();
    /* haze drifting through the light */
    ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
    const hx = -((t * 18) % 1024);
    ctx.globalAlpha = (d ? 0.32 : 0.22) * (0.75 + L.bass * 0.4);
    for (let x = hx; x < W; x += 1024) ctx.drawImage(HAZE, x, 210, 1024, 260);
    const hx2 = -((t * 9 + 500) % 1024);
    ctx.globalAlpha = (d ? 0.22 : 0.16);
    for (let x = hx2; x < W; x += 1024) ctx.drawImage(HAZE, x, 60, 1024, 220);
    /* beams */
    const strobeOn = strobe > 0 && Math.floor(t * 24) % 2 === 0;
    for (let i = 0; i < RIG.length; i++) {
      bAng[i] += (beamTarget(i, t) - bAng[i]) * Math.min(1, dt * 3);
      const a = bAng[i], x = RIG[i], ci = (i + (beamPat % 2)) % 3;
      const img = strobeOn ? BEAM[3] : BEAM[ci];
      const amp = (d ? 0.5 : 0.34) +L.mid * 0.25 + L.beat * 0.3 * k + (strobeOn ? 0.4 : 0);
      const wS = 1.1 + L.bass * 0.35 * k, len = 780;
      ctx.save(); ctx.translate(x, sy); ctx.rotate(a);
      ctx.globalAlpha = clamp(amp, 0, 1); ctx.drawImage(img, -48 * wS, 0, 96 * wS, len);
      ctx.restore();
      /* light pool where the beam meets the floor */
      const fy = stage ? DK.front - 16 : HOR + 30, ca = Math.cos(a);
      if (ca > 0.3) {
        const s = (fy - sy) / ca, px = x - Math.sin(a) * s;
        if (px > -60 && px < W + 60) spr(GLOWS()[ci], px, fy, 150 * wS, 30, (d ? 0.55 : 0.35) * clamp(amp, 0, 1));
      }
      if (stage) fixtureHead(x, sy - 8, a, [P.a, P.b, P.c][ci], clamp(amp - 0.3, 0, 1));
      ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
      spr(strobeOn ? GW : GLOWS()[ci], x - Math.sin(a) * 4, sy + Math.cos(a) * 4, 46 + L.beat * 40, 46 + L.beat * 40, 0.8);
    }
    ctx.restore();
  }

  /* ---------- crowd ---------- */
  const ROWS = [
    { yh: 516, r: 6, sp: 15, seed: 4, amp: 1.5 },
    { yh: 566, r: 9, sp: 23, seed: 1, amp: 2.5 },
    { yh: 620, r: 13.5, sp: 35, seed: 2, amp: 4 },
    { yh: 690, r: 22, sp: 58, seed: 3, amp: 7 }
  ];
  ROWS.forEach((row) => {
    row.people = []; let x = -24, i = 0;
    while (x < W + 40) {
      const h = (s) => hash1(i, row.seed * 50 + s);
      const r = row.r * (0.85 + h(1) * 0.3), raise = h(3);
      row.people.push({
        x, yh: row.yh + (h(2) - 0.5) * row.r * 0.9, r, sw: r * (1.8 + h(4) * 0.45), g: i % 2,
        arms: raise < 0.3 ? 2 : raise < 0.6 ? 1 : 0, side: h(5) < 0.5 ? -1 : 1, spread: 0.15 + h(6) * 0.35,
        ph: h(7) * TAU, sp: 2 + h(8) * 3, hair: h(9), phone: h(10) < 0.35 ? (h(11) < 0.6 ? 1 : 2) : 0
      });
      x += row.sp * (0.75 + h(12) * 0.5); i++;
    }
    row.top = Math.floor(row.yh - row.r * 2.2 - 6);
    row.cv = [mk(W + 40, H - row.top + 16), mk(W + 40, H - row.top + 16)];
  });
  function personPath(g, p, oy) {
    const r = p.r, x = p.x + 20, y = p.yh - oy;
    g.moveTo(x + r * 0.8, y); g.ellipse(x, y, r * 0.8, r, 0, 0, TAU);
    if (p.hair < 0.2) { g.moveTo(x + r * 0.45, y - r * 0.95); g.arc(x, y - r * 0.95, r * 0.45, 0, TAU); }
    else if (p.hair < 0.4) { g.moveTo(x - r * 0.3, y - r * 0.2); g.ellipse(x - r * 0.85, y + r * 0.3, r * 0.3, r * 0.75, 0.3, 0, TAU); }
    else if (p.hair < 0.5) { g.moveTo(x - r * 0.9, y - r * 0.35); g.ellipse(x - r * 0.1, y - r * 0.45, r * 0.95, r * 0.55, 0, Math.PI, TAU); g.lineTo(x + r * 1.4, y - r * 0.3); g.lineTo(x + r * 0.8, y - r * 0.2); }
    else if (p.hair > 0.8) { g.moveTo(x - r * 0.95, y + r * 0.9); g.quadraticCurveTo(x - r * 1.15, y - r * 0.3, x, y - r * 1.12); g.quadraticCurveTo(x + r * 1.15, y - r * 0.3, x + r * 0.95, y + r * 0.9); }
    g.rect(x - r * 0.33, y + r * 0.6, r * 0.66, r * 0.9);
    const sw = p.sw, sy = y + r * 1.35, bot = H - oy + 16;
    g.moveTo(x - sw, bot); g.lineTo(x - sw, sy + r * 0.9); g.quadraticCurveTo(x - sw, sy, x - sw + r * 0.9, sy);
    g.lineTo(x + sw - r * 0.9, sy); g.quadraticCurveTo(x + sw, sy, x + sw, sy + r * 0.9); g.lineTo(x + sw, bot); g.closePath();
  }
  let rowFill = [], rowRim = [];
  function buildCrowd() {
    const d = P.dark;
    rowFill = d ? [hs(P.a, 28, 15), hs(P.a, 30, 10), hs(P.a, 32, 6), hs(P.a, 35, 2.5)] : [hs(P.a, 20, 50), hs(P.a, 22, 40), hs(P.a, 26, 27), hs(P.a, 30, 14)];
    rowRim = d ? [hs(P.b, 60, 45, 0.6), hs(P.b, 70, 50, 0.8), hs(P.b, 80, 58, 0.85), hs(P.a, 85, 62, 0.85)] : [hs(P.warm, 85, 78, 0.7), hs(P.warm, 90, 78, 0.85), hs(P.warm, 92, 76, 0.85), hs(P.warm + 6, 95, 74, 0.9)];
    ROWS.forEach((row, ri) => {
      row.cv.forEach((cv, gi) => {
        const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
        for (const pass of [0, 1]) {
          g.save(); if (!pass) g.translate(0, -1.6 - ri * 0.4);
          g.fillStyle = pass ? rowFill[ri] : rowRim[ri]; g.beginPath();
          for (const p of row.people) if (p.g === gi) personPath(g, p, row.top);
          g.fill(); g.restore();
        }
      });
    });
  }
  let bLag = 0;
  const PH = [];
  function fxCrowd(t, dt) {
    ensure();
    const d = P.dark, k = inten();
    bLag += (L.bass - bLag) * Math.min(1, dt * 5);
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ROWS.forEach((row, ri) => {
      for (let gi = 0; gi < 2; gi++) {
        const bob = -(gi ? bLag : L.bass) * row.amp * k + Math.sin(t * 1.3 + ri + gi * 2) * 0.8;
        const sway = Math.sin(t * 0.6 + ri * 1.7 + gi) * 2 * k;
        ctx.drawImage(row.cv[gi], -20 + sway, row.top + bob);
        /* raised arms, drawn live so they pump on the beat */
        const arms = new Path2D(), hands = new Path2D(); PH.length = 0;
        for (const p of row.people) {
          if (p.g !== gi || !p.arms) continue;
          const r = p.r, sy = p.yh + r * 1.55 + bob, px = p.x + sway;
          for (let s = 0; s < p.arms; s++) {
            const side = p.arms === 1 ? p.side : (s ? 1 : -1);
            const pump = L.beat * 0.35 * k + Math.sin(t * p.sp + p.ph + s * 1.3) * 0.12 * (0.4 + L.mid);
            const ang = side * Math.max(0.02, p.spread - pump * 0.4), len = r * 3.5 * (0.92 + pump * 0.18);
            const sx = px + side * p.sw * 0.68, hx = sx + Math.sin(ang) * len, hy = sy - Math.cos(ang) * len;
            const ex = (sx + hx) / 2 + side * r * 0.45, ey = (sy + hy) / 2 + r * 0.25;
            arms.moveTo(sx, sy); arms.quadraticCurveTo(ex, ey, hx, hy);
            hands.moveTo(hx + r * 0.36, hy); hands.arc(hx, hy, r * 0.36, 0, TAU);
            if (p.phone && s === 0) PH.push(hx, hy - r * 0.35, r, p.phone, p.ph);
          }
        }
        ctx.lineWidth = row.r * 0.55;
        ctx.save(); ctx.translate(0, -1.4); ctx.strokeStyle = rowRim[ri]; ctx.stroke(arms); ctx.restore();
        ctx.strokeStyle = rowFill[ri]; ctx.stroke(arms); ctx.fillStyle = rowFill[ri]; ctx.fill(hands);
        /* phone screens and light sticks */
        for (let j = 0; j < PH.length; j += 5) {
          const x = PH[j], y = PH[j + 1], r = PH[j + 2], kind = PH[j + 3], ph = PH[j + 4];
          if (kind === 1) {
            ctx.fillStyle = d ? hs(205, 60, 90) : hs(205, 40, 94); ctx.fillRect(x - r * 0.22, y - r * 0.42, r * 0.44, r * 0.72);
            if (d) { ctx.globalCompositeOperation = 'lighter'; spr(GPHONE, x, y - r * 0.1, r * 5, r * 5, 0.3 + 0.15 * Math.sin(t * 3 + ph) + L.bass * 0.2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
          } else {
            const gs = GLOWS()[Math.floor(ph) % 3], hh = [P.a, P.b, P.c][Math.floor(ph) % 3];
            ctx.strokeStyle = hs(hh, 95, d ? 70 : 60); ctx.lineWidth = r * 0.22;
            ctx.beginPath(); ctx.moveTo(x, y + r * 0.2); ctx.lineTo(x + Math.sin(t * 4 + ph) * r * 0.5, y - r * 0.9); ctx.stroke();
            ctx.globalCompositeOperation = d ? 'lighter' : 'screen'; spr(gs, x, y - r * 0.3, r * 5, r * 5, 0.5 + L.beat * 0.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          }
        }
      }
    });
    ctx.restore();
  }

  /* ---------- confetti cannons, CO2 jets and glitter (overlay) ---------- */
  const CF = [], GL = [];
  let CFC = [], jet = 0, cfAcc = 0;
  const JET = mk(80, 320);
  (() => {
    const g = JET.getContext('2d');
    for (let i = 0; i < 40; i++) {
      const u = i / 40, y = 320 - u * 300, r = 8 + u * 34, gr = g.createRadialGradient(40, y, 0, 40, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,' + (0.16 * (1 - u * 0.7)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(40 - r, y - r, r * 2, r * 2);
    }
  })();
  function buildConfettiColours() {
    const d = P.dark, fl = d ? 64 : 58, bl = d ? 36 : 38;
    const base = [[P.a, 90], [P.b, 90], [P.c, 85], [46, 95], [330, 92], [195, 92], [220, 8]];
    CFC = base.map(([h, s]) => [hs(h, s, s < 20 ? 88 : fl), hs(h, s, s < 20 ? 55 : bl)]);
  }
  function addPiece(x, y, vx, vy) {
    if (CF.length > 460) CF.splice(0, 40);
    CF.push({ x, y, vx, vy, rot: rnd() * TAU, rs: (rnd() - 0.5) * 9, fl: rnd() * TAU, fs: 4 + rnd() * 9, w: 7 + rnd() * 6, h: 3.5 + rnd() * 3, c: (rnd() * 7) | 0, z: 0.6 + rnd() * 0.65, sw: rnd() * TAU });
  }
  function burst(power) {
    const stage = fxOn('stage'), y0 = stage ? DK.front - 8 : H - 30;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 171 : W - 171;
      for (let i = 0; i < 80 * power; i++) addPiece(x0 + (rnd() - 0.5) * 16, y0, -side * (rnd() * 340 - 40), -(560 + rnd() * 460));
    }
    jet = 1;
  }
  function fxConfetti(t, dt) {
    ensure();
    const d = P.dark, k = inten(), stage = fxOn('stage');
    /* a few pieces always drifting down from the rig */
    cfAcc += dt * (3 + L.treble * 14 * k);
    while (cfAcc > 1) { cfAcc -= 1; addPiece(rnd() * W, -10, (rnd() - 0.5) * 30, 20 + rnd() * 40); }
    if (!CF.length && t > 0.5) burst(0.6);
    ctx.save(); ctx.globalAlpha = 1;
    /* CO2 jets */
    if (jet > 0.01) {
      jet = Math.max(0, jet - dt * 1.4);
      const y0 = stage ? DK.front - 8 : H - 30, s = 0.8 + (1 - jet) * 0.6;
      ctx.globalCompositeOperation = d ? 'lighter' : 'source-over'; ctx.globalAlpha = jet * (d ? 0.9 : 0.8);
      for (const x0 of [171, W - 171]) ctx.drawImage(JET, x0 - 40 * s, y0 - 320 * s, 80 * s, 320 * s);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    const paths = [];
    for (let i = 0; i < 15; i++) paths.push(new Path2D());
    for (let i = CF.length - 1; i >= 0; i--) {
      const p = CF[i];
      p.vy += 420 * dt; p.vx *= 1 - Math.min(1, dt * 1.5);
      if (p.vy > 70) p.vy += (70 - p.vy) * Math.min(1, dt * 4);
      p.sw += dt * 2.2; p.fl += dt * p.fs; p.rot += dt * p.rs;
      p.x += (p.vx + Math.sin(p.sw) * 28 * p.z) * dt; p.y += p.vy * dt;
      if (p.y > H + 20 || p.x < -40 || p.x > W + 40) { CF.splice(i, 1); continue; }
      const cf = Math.cos(p.fl), hw = p.w * 0.5 * p.z * (0.15 + 0.85 * Math.abs(cf)), hh = p.h * 0.5 * p.z;
      const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
      const ax = cr * hw, ay = sr * hw, bx = -sr * hh, by = cr * hh;
      const path = paths[Math.abs(Math.sin(p.fl)) > 0.985 ? 14 : p.c * 2 + (cf > 0 ? 0 : 1)];
      path.moveTo(p.x + ax + bx, p.y + ay + by); path.lineTo(p.x - ax + bx, p.y - ay + by);
      path.lineTo(p.x - ax - bx, p.y - ay - by); path.lineTo(p.x + ax - bx, p.y + ay - by); path.closePath();
    }
    for (let i = 0; i < 14; i++) { ctx.fillStyle = CFC[i >> 1] ? CFC[i >> 1][i & 1] : '#fff'; ctx.fill(paths[i]); }
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill(paths[14]);
    /* glitter */
    if (GL.length < 40 && rnd() < dt * (4 + L.treble * 30 * k)) GL.push({ x: 120 + rnd() * (W - 240), y: 60 + rnd() * 380, life: 1, r: 4 + rnd() * 7 });
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    for (let i = GL.length - 1; i >= 0; i--) {
      const s = GL[i]; s.life -= dt * 1.6; s.y += dt * 12;
      if (s.life <= 0) { GL.splice(i, 1); continue; }
      const a = Math.sin(s.life * Math.PI);
      glint(s.x, s.y, s.r * (0.6 + a * 0.6 + L.beat * 0.4), clamp(a * 0.9, 0, 1));
    }
    ctx.restore();
  }

  /* ---------- props ---------- */
  function chromeGrad(y0, y1) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#c9cfdc'); g.addColorStop(0.55, '#7d8496'); g.addColorStop(0.75, '#e3e7f0'); g.addColorStop(1, '#9aa1b2');
    return g;
  }
  function drawStarShades(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const s = 1 + fx.beat * 0.07, R = 0.205 * s, r = 0.1 * s;
    ctx.strokeStyle = chromeGrad(-0.2, 0.2); ctx.lineWidth = 0.02;
    ctx.beginPath(); ctx.moveTo(-0.075, -0.04); ctx.quadraticCurveTo(0, -0.09, 0.075, -0.04); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.42, -0.06); ctx.lineTo(-0.5, -0.03); ctx.moveTo(0.42, -0.06); ctx.lineTo(0.5, -0.03); ctx.stroke();
    for (const cx of [-0.25, 0.25]) {
      const g = ctx.createLinearGradient(0, -R, 0, R);
      g.addColorStop(0, 'hsla(322,95%,62%,0.95)'); g.addColorStop(0.55, 'hsla(300,80%,45%,0.93)'); g.addColorStop(1, 'hsla(262,80%,32%,0.95)');
      ctx.beginPath(); starPath(ctx, cx, 0.01, R, r, -Math.PI / 2); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(40,10,50,0.6)'; ctx.lineWidth = 0.034; ctx.stroke();
      ctx.strokeStyle = chromeGrad(-R, R); ctx.lineWidth = 0.022; ctx.stroke();
      ctx.save(); ctx.beginPath(); starPath(ctx, cx, 0.01, R * 0.9, r * 0.9, -Math.PI / 2); ctx.clip();
      const sx = cx - 0.3 + ((t * 0.3) % 1.6) * 0.45, a = 0.22 + fx.beat * 0.4 + fx.sparkle * 0.3;
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(sx, -0.25); ctx.lineTo(sx + 0.06, -0.25); ctx.lineTo(sx - 0.06, 0.25); ctx.lineTo(sx - 0.12, 0.25); ctx.closePath(); ctx.fill();
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const an = -Math.PI / 2 + i * TAU / 5, x = cx + Math.cos(an) * R, y = 0.01 + Math.sin(an) * R;
        const b = clamp(0.5 + 0.5 * Math.sin(t * 3 + i * 1.7 + cx * 9) + fx.beat * 0.5, 0, 1);
        ctx.fillStyle = 'hsl(' + (190 + i * 30) + ' 80% ' + (70 + b * 25).toFixed(0) + '%)'; ctx.beginPath(); ctx.arc(x, y, 0.016, 0, TAU); ctx.fill();
        if (b > 0.85) glint(x, y, 0.05 * b, b);
      }
    }
    ctx.restore();
  }
  function drawHeartShades(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const pump = 1 + fx.beat * 0.12;
    ctx.strokeStyle = 'hsl(340 80% 58%)'; ctx.lineWidth = 0.028;
    ctx.beginPath(); ctx.moveTo(-0.07, -0.03); ctx.quadraticCurveTo(0, -0.08, 0.07, -0.03); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.43, -0.05); ctx.lineTo(-0.5, -0.02); ctx.moveTo(0.43, -0.05); ctx.lineTo(0.5, -0.02); ctx.stroke();
    for (const cx of [-0.245, 0.245]) {
      const s = 0.2 * pump, cy = 0.02;
      ctx.beginPath(); heartPath(ctx, cx, cy, s);
      const g = ctx.createLinearGradient(0, cy - s, 0, cy + s);
      g.addColorStop(0, 'hsla(350,95%,58%,0.92)'); g.addColorStop(1, 'hsla(335,90%,34%,0.95)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'hsl(338 85% 46%)'; ctx.lineWidth = 0.05; ctx.stroke();
      ctx.strokeStyle = 'hsl(335 95% 74%)'; ctx.lineWidth = 0.024; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + fx.sparkle * 0.3 + fx.beat * 0.25).toFixed(2) + ')';
      ctx.beginPath(); ctx.ellipse(cx - s * 0.42, cy - s * 0.32, s * 0.18, s * 0.08, -0.7, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - s * 0.18, cy - s * 0.14, s * 0.04, 0, TAU); ctx.fill();
      if (fx.beat > 0.6) glint(cx + s * 0.45, cy - s * 0.4, 0.07 * fx.beat, fx.beat);
    }
    ctx.restore();
  }
  function drawHeadset(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const ex = 0.5, ey = 0.16;
    /* band going up behind the head */
    const band = ctx.createLinearGradient(0, ey, 0, -0.5);
    band.addColorStop(0, 'rgba(25,25,32,0.95)'); band.addColorStop(1, 'rgba(25,25,32,0)');
    ctx.strokeStyle = band; ctx.lineWidth = 0.022;
    ctx.beginPath(); ctx.moveTo(ex - 0.01, ey); ctx.quadraticCurveTo(ex + 0.04, -0.3, ex - 0.12, -0.5); ctx.stroke();
    /* boom arm to the mouth */
    const mx = 0.1, my = 0.52;
    ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 0.03;
    ctx.beginPath(); ctx.moveTo(ex - 0.02, ey + 0.05); ctx.bezierCurveTo(ex - 0.02, 0.45, 0.33, my + 0.02, mx + 0.04, my); ctx.stroke();
    ctx.strokeStyle = chromeGrad(ey, my); ctx.lineWidth = 0.015; ctx.stroke();
    /* ear piece */
    const eg = ctx.createRadialGradient(ex - 0.015, ey - 0.03, 0.005, ex, ey, 0.085);
    eg.addColorStop(0, '#5a5a68'); eg.addColorStop(1, '#101015');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, 0.065, 0.1, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = chromeGrad(ey - 0.09, ey + 0.09); ctx.lineWidth = 0.014; ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, x = ex + Math.cos(a) * 0.04, y = ey + Math.sin(a) * 0.066;
      const b = clamp(0.5 + 0.5 * Math.sin(t * 4 + i) + fx.beat * 0.4, 0, 1);
      ctx.fillStyle = 'hsl(' + (300 + i * 8) + ' 90% ' + (60 + b * 30).toFixed(0) + '%)'; ctx.beginPath(); ctx.arc(x, y, 0.008, 0, TAU); ctx.fill();
    }
    /* mic capsule covered in rhinestones */
    const cg = ctx.createRadialGradient(mx - 0.015, my - 0.016, 0.003, mx, my, 0.062);
    cg.addColorStop(0, '#4b4b58'); cg.addColorStop(1, '#0c0c10');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(mx, my, 0.062, 0.044, -0.2, 0, TAU); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const x = mx + (hash1(i, 71) - 0.5) * 0.08, y = my + (hash1(i, 72) - 0.5) * 0.055;
      const b = clamp(0.5 + 0.5 * Math.sin(t * 5 + i * 2) + fx.beat * 0.6 + fx.sparkle * 0.4, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.4 + b * 0.6).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x, y, 0.006, 0, TAU); ctx.fill();
      if (b > 0.9 && i < 2) glint(x, y, 0.045 * b, b);
    }
    /* sound waves when singing */
    if (fx.sparkle > 0.15) {
      ctx.strokeStyle = 'hsla(320,95%,70%,' + clamp(fx.sparkle, 0, 1).toFixed(2) + ')'; ctx.lineWidth = 0.012;
      for (let k = 1; k <= 3; k++) { const rr = 0.04 + k * 0.035 + ((t * 0.12) % 0.035); ctx.beginPath(); ctx.arc(mx, my, rr, Math.PI * 0.6, Math.PI * 1.15); ctx.stroke(); }
    }
    ctx.restore();
  }
  const TIARA_N = 13;
  const tiaraBand = (u) => 0.05 - 0.15 * Math.sin(Math.PI * u);
  const tiaraX = (u) => -0.44 + 0.88 * u;
  function drawTiara(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(0, -fx.beat * 0.015);
    /* filigree outline */
    ctx.beginPath(); ctx.moveTo(tiaraX(0), tiaraBand(0));
    for (let j = 0; j <= TIARA_N; j++) {
      const u = j / TIARA_N, x = tiaraX(u), yb = tiaraBand(u);
      const hgt = j % 2 ? 0.03 + 0.04 * Math.sin(Math.PI * u) : 0.05 + 0.2 * Math.pow(Math.sin(Math.PI * u), 3);
      if (j) { const pu = (j - 0.5) / TIARA_N; ctx.quadraticCurveTo(tiaraX(pu), tiaraBand(pu) - hgt * 0.4, x, yb - hgt); } else ctx.lineTo(x, yb - hgt);
    }
    for (let j = TIARA_N; j >= 0; j--) { const u = j / TIARA_N; ctx.lineTo(tiaraX(u), tiaraBand(u) + 0.022); }
    ctx.closePath();
    ctx.fillStyle = 'rgba(225,230,245,0.28)'; ctx.fill();
    ctx.strokeStyle = 'rgba(60,60,80,0.55)'; ctx.lineWidth = 0.022; ctx.stroke();
    ctx.strokeStyle = chromeGrad(-0.35, 0.08); ctx.lineWidth = 0.012; ctx.stroke();
    /* inner loops */
    ctx.strokeStyle = chromeGrad(-0.3, 0.05); ctx.lineWidth = 0.008;
    for (let j = 1; j < TIARA_N; j++) {
      const u = j / TIARA_N, x = tiaraX(u), yb = tiaraBand(u), big = j % 2 === 0;
      const rr = big ? 0.02 + 0.04 * Math.pow(Math.sin(Math.PI * u), 2) : 0.016;
      ctx.beginPath(); ctx.arc(x, yb - rr - 0.01, rr, 0, TAU); ctx.stroke();
    }
    /* band rhinestones */
    for (let j = 0; j <= 26; j++) {
      const u = j / 26, x = tiaraX(u), y = tiaraBand(u) + 0.011, b = clamp(0.5 + 0.5 * Math.sin(t * 3 + j * 0.9) + fx.beat * 0.5, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + b * 0.5).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x, y, 0.009, 0, TAU); ctx.fill();
    }
    /* gems on the peaks */
    for (let j = 0; j <= TIARA_N; j += 2) {
      const u = j / TIARA_N, x = tiaraX(u), hgt = 0.05 + 0.2 * Math.pow(Math.sin(Math.PI * u), 3), y = tiaraBand(u) - hgt;
      const centre = j === 6 || j === 7, r = centre ? 0.045 : 0.018, hue = centre ? 325 : (j % 4 ? 200 : 290);
      const b = clamp(0.5 + 0.5 * Math.sin(t * 2.5 + j) + fx.beat * 0.6 + fx.sparkle * 0.3, 0, 1);
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, 'hsl(' + hue + ' 90% ' + (80 + b * 15).toFixed(0) + '%)'); g.addColorStop(1, 'hsl(' + hue + ' 85% 38%)');
      ctx.fillStyle = g; ctx.beginPath();
      if (centre) { ctx.moveTo(x, y - r * 1.5); ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.2, x, y - r * 1.5); }
      else ctx.arc(x, y, r, 0, TAU);
      ctx.fill(); ctx.strokeStyle = chromeGrad(y - r, y + r); ctx.lineWidth = 0.007; ctx.stroke();
      if (b > 0.82) glint(x + r * 0.3, y - r * 0.3, (centre ? 0.11 : 0.06) * b, b);
    }
    ctx.restore();
  }
  /* sequin positions for the bucket hat, in unit space */
  const SEQ = [];
  (() => {
    for (let y = -0.39, row = 0; y < 0.0; y += 0.038, row++) {
      const hw = lerp(0.235, 0.3, (y + 0.42) / 0.42) - 0.02;
      for (let x = -hw + (row % 2) * 0.021; x <= hw; x += 0.042) SEQ.push({ x, y, h: hash1(SEQ.length, 801), p: hash1(SEQ.length, 802) * TAU });
    }
    for (const v of [0.22, 0.52, 0.82]) {
      for (let u = 0; u <= 1.0001; u += 0.045) {
        const xb = lerp(-0.3, 0.3, u), xo = lerp(-0.48, 0.48, u), yo = 0.13 + 0.06 * Math.sin(Math.PI * u);
        SEQ.push({ x: lerp(xb, xo, v), y: lerp(0.005, yo, v), h: hash1(SEQ.length, 801), p: hash1(SEQ.length, 802) * TAU });
      }
    }
  })();
  function drawBucket(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(0, -0.06 - fx.beat * 0.02);
    const holo = () => { const g = ctx.createLinearGradient(-0.5, -0.4, 0.5, 0.2); g.addColorStop(0, 'hsl(320 80% 72%)'); g.addColorStop(0.35, 'hsl(270 70% 74%)'); g.addColorStop(0.7, 'hsl(195 80% 72%)'); g.addColorStop(1, 'hsl(320 80% 74%)'); return g; };
    /* brim */
    ctx.beginPath(); ctx.moveTo(-0.31, 0); ctx.lineTo(0.31, 0); ctx.lineTo(0.48, 0.13); ctx.quadraticCurveTo(0, 0.25, -0.48, 0.13); ctx.closePath();
    ctx.fillStyle = holo(); ctx.fill(); ctx.strokeStyle = 'hsl(280 40% 35%)'; ctx.lineWidth = 0.012; ctx.stroke();
    const sh = ctx.createLinearGradient(0, 0, 0, 0.2); sh.addColorStop(0, 'rgba(40,10,60,0.35)'); sh.addColorStop(1, 'rgba(40,10,60,0)');
    ctx.fillStyle = sh; ctx.fill();
    /* crown */
    ctx.beginPath(); ctx.moveTo(-0.31, 0.01); ctx.lineTo(-0.25, -0.38); ctx.quadraticCurveTo(0, -0.47, 0.25, -0.38); ctx.lineTo(0.31, 0.01); ctx.closePath();
    ctx.fillStyle = holo(); ctx.fill();
    const cs = ctx.createLinearGradient(-0.3, 0, 0.3, 0); cs.addColorStop(0, 'rgba(40,10,60,0.3)'); cs.addColorStop(0.4, 'rgba(255,255,255,0.12)'); cs.addColorStop(1, 'rgba(40,10,60,0.35)');
    ctx.fillStyle = cs; ctx.fill(); ctx.strokeStyle = 'hsl(280 40% 35%)'; ctx.lineWidth = 0.012; ctx.stroke();
    /* sequins */
    let best = null, bv = 0;
    for (const s of SEQ) {
      const b = clamp(0.5 + 0.5 * Math.sin(t * 3 + s.p + s.x * 9) * 0.8 + fx.beat * 0.45 + fx.sparkle * 0.25, 0, 1);
      ctx.fillStyle = 'hsl(' + (290 + s.h * 120 + t * 20).toFixed(0) + ' 85% ' + (55 + b * 35).toFixed(0) + '%)';
      ctx.beginPath(); ctx.arc(s.x, s.y, 0.015, 0, TAU); ctx.fill();
      if (b > bv) { bv = b; best = s; }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.005;
    ctx.beginPath(); ctx.moveTo(-0.45, 0.13); ctx.quadraticCurveTo(0, 0.235, 0.45, 0.13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.3, 0.0); ctx.lineTo(0.3, 0.0); ctx.stroke();
    if (best && bv > 0.8) glint(best.x, best.y, 0.08 * bv, bv);
    ctx.restore();
  }
  const BFLY = [{ u: 0.04, s: 0.06, h: 320 }, { u: 0.22, s: 0.075, h: 270 }, { u: 0.42, s: 0.06, h: 195 }, { u: 0.6, s: 0.08, h: 330 }, { u: 0.8, s: 0.065, h: 160 }, { u: 0.97, s: 0.07, h: 285 }];
  function wing(s) {
    ctx.beginPath();
    ctx.moveTo(0, -0.02 * s); ctx.bezierCurveTo(0.25 * s, -1.0 * s, 1.15 * s, -0.95 * s, 0.95 * s, -0.15 * s); ctx.bezierCurveTo(0.85 * s, 0.08 * s, 0.35 * s, 0.05 * s, 0, 0);
    ctx.moveTo(0, 0.04 * s); ctx.bezierCurveTo(0.6 * s, 0.05 * s, 0.8 * s, 0.7 * s, 0.38 * s, 0.75 * s); ctx.bezierCurveTo(0.12 * s, 0.78 * s, 0.05 * s, 0.4 * s, 0, 0.04 * s);
  }
  function drawButterflies(t, fx) {
    ctx.save(); ctx.lineJoin = 'round';
    BFLY.forEach((b, i) => {
      const x = -0.46 + 0.92 * b.u, y = 0.02 - 0.16 * Math.sin(Math.PI * b.u), s = b.s * (1 + fx.beat * 0.1);
      const flap = 0.55 + 0.45 * Math.abs(Math.cos(t * (3 + fx.beat * 6) + i * 1.3));
      ctx.save(); ctx.translate(x, y); ctx.rotate((b.u - 0.5) * 1.1 + Math.sin(t * 1.5 + i) * 0.08);
      const g = ctx.createRadialGradient(0, 0, s * 0.05, 0, 0, s * 1.1);
      g.addColorStop(0, 'hsl(' + (b.h + 30) + ' 90% 88%)'); g.addColorStop(0.6, 'hsl(' + b.h + ' 85% 66%)'); g.addColorStop(1, 'hsl(' + (b.h - 20) + ' 80% 48%)');
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(side * flap, 1); wing(s);
        ctx.fillStyle = g; ctx.globalAlpha = 0.95; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.006; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + fx.beat * 0.45).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(0.55 * s, -0.5 * s, 0.07 * s, 0, TAU); ctx.arc(0.75 * s, -0.25 * s, 0.05 * s, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#d8dce8'; ctx.beginPath(); ctx.ellipse(0, 0.1 * s, 0.07 * s, 0.5 * s, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8b90a3'; ctx.lineWidth = 0.004; ctx.beginPath(); ctx.moveTo(0, -0.35 * s); ctx.quadraticCurveTo(-0.15 * s, -0.7 * s, -0.3 * s, -0.75 * s); ctx.moveTo(0, -0.35 * s); ctx.quadraticCurveTo(0.15 * s, -0.7 * s, 0.3 * s, -0.75 * s); ctx.stroke();
      const bb = clamp(fx.beat + fx.sparkle * 0.5 + (Math.sin(t * 2 + i * 2) > 0.92 ? 0.6 : 0), 0, 1);
      if (bb > 0.55) glint(0.5 * s * flap, -0.45 * s, s * 0.9 * bb, bb);
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---------- beats ---------- */
  function onBeat() {
    beatN++;
    if (beatN % 8 === 0) beamPat++;
    if (beatN % 16 === 0) wallMode++;
    wallFlash = 1; parFlash = 1;
    if (L.bass > 0.55 && beatN % 2 === 0) strobe = 0.14;
    if (fxOn('confetti') && (beatN % 16 === 0 || (L.bass > 0.8 && tNow - lastBurst > 5))) { burst(1); lastBurst = tNow; }
  }

  ensure(true);

  return {
    id: 'pop', name: 'Pop', emoji: '🎤',
    tagline: 'Pop arena sing-along: LED walls, sweeping spotlights, phone lights and confetti cannons.',
    fonts: { display: "'Bungee', 'Righteous', system-ui, sans-serif", href: 'https://fonts.googleapis.com/css2?family=Bungee&display=swap' },
    fx: [
      { id: 'skyline', name: 'City skyline', on: false, fn: fxSkyline },
      { id: 'wall', name: 'LED wall', on: true, fn: fxWall },
      { id: 'stage', name: 'Stage & truss', on: true, fn: fxStage },
      { id: 'beams', name: 'Spotlights & haze', on: true, fn: fxBeams },
      { id: 'crowd', name: 'Crowd', on: true, fn: fxCrowd },
      { id: 'confetti', name: 'Confetti', on: true, fn: fxConfetti, overlay: true }
    ],
    order: ['skyline', 'wall', 'stage', 'beams', 'crowd', 'confetti'],
    backdrop,
    onTheme: () => ensure(true),
    onBeat,
    presets: [
      { id: 'arena', name: 'Arena Night', dark: true, hue: 282, tint: 40, accent: { h: 322, s: 90, l: 64 }, stops: [[322, 90], [215, 90], [275, 75]], effects: ['wall', 'stage', 'beams', 'crowd', 'confetti'] },
      { id: 'neon', name: 'Neon Pulse', dark: true, hue: 250, tint: 45, accent: { h: 185, s: 90, l: 58 }, stops: [[190, 92], [305, 92], [255, 80]], effects: ['skyline', 'wall', 'stage', 'beams', 'crowd', 'confetti'] },
      { id: 'chrome', name: 'Chrome Midnight', dark: true, hue: 225, tint: 22, accent: { h: 210, s: 30, l: 78 }, stops: [[228, 35], [200, 60], [330, 55]], effects: ['wall', 'stage', 'beams', 'crowd'] },
      { id: 'bubblegum', name: 'Bubblegum', dark: false, hue: 330, tint: 70, accent: { h: 328, s: 80, l: 50 }, stops: [[328, 85], [280, 60], [195, 75]], effects: ['wall', 'stage', 'beams', 'crowd', 'confetti'] },
      { id: 'rooftop', name: 'Rooftop Sunset', dark: false, hue: 22, tint: 60, accent: { h: 14, s: 80, l: 48 }, stops: [[22, 92], [338, 78], [265, 55]], effects: ['skyline', 'stage', 'beams', 'crowd', 'confetti'] },
      { id: 'lilac', name: 'Lilac Daydream', dark: false, hue: 270, tint: 45, accent: { h: 272, s: 55, l: 48 }, stops: [[272, 60], [305, 65], [200, 55]], effects: ['skyline', 'wall', 'crowd', 'confetti'] }
    ],
    defaultTheme: 'arena',
    pickPreset: (r) => {
      const e = (r && r.energy) || 0.1, b = (r && r.bpm) || 110, br = (r && r.bright) || 0.08;
      if (e > 0.12 && b >= 118) return 'neon';
      if (e > 0.11) return 'arena';
      if (br > 0.09) return 'bubblegum';
      if (b < 95) return 'rooftop';
      return e < 0.07 ? 'lilac' : 'chrome';
    },
    palettes: {
      popstar: ['Popstar', [[322, 90], [215, 90], [275, 75]]],
      sunsetpop: ['Sunset Pop', [[22, 92], [338, 78], [48, 90]]],
      lilac: ['Lilac', [[272, 60], [305, 65], [240, 45]]],
      chrome: ['Chrome', [[220, 18], [200, 40], [260, 25]]],
      electric: ['Electric', [[190, 95], [150, 85], [305, 92]]]
    },
    acc: {
      'pop-starshades': { name: 'Star sunglasses', anchor: 'eyes', wMul: 1.18, mx: 0.5, my: 0.4, msize: 0.22, draw: drawStarShades },
      'pop-hearts': { name: 'Heart glasses', anchor: 'eyes', wMul: 1.15, mx: 0.5, my: 0.4, msize: 0.22, draw: drawHeartShades },
      'pop-mic': { name: 'Popstar headset mic', anchor: 'eyes', wMul: 1.05, mx: 0.5, my: 0.4, msize: 0.24, draw: drawHeadset },
      'pop-tiara': { name: 'Rhinestone tiara', anchor: 'crown', wMul: 1.05, mx: 0.5, my: 0.26, msize: 0.25, draw: drawTiara },
      'pop-bucket': { name: 'Glitter bucket hat', anchor: 'top', wMul: 1.45, mx: 0.5, my: 0.28, msize: 0.32, draw: drawBucket },
      'pop-butterflies': { name: 'Butterfly clips', anchor: 'crown', wMul: 1.3, mx: 0.5, my: 0.26, msize: 0.27, draw: drawButterflies }
    },
    fallback: ['pop-starshades', 'pop-mic', 'pop-hearts', 'pop-tiara', 'pop-bucket', 'pop-butterflies'],
    match: [
      [/\b(star|stars|superstar|shine|shining|fame|famous|spotlight|glitter|bright)\b/i, 'pop-starshades'],
      [/\b(love|lover|heart|hearts|kiss|crush|baby|valentine)\b/i, 'pop-hearts'],
      [/\b(party|dance|dancing|shake|sing|stage|club|tonight|move|mic)\b/i, 'pop-mic'],
      [/\b(queen|princess|royal|royals|crown|diamond|diamonds|tiara|gold|golden)\b/i, 'pop-tiara'],
      [/\b(sugar|sweet|espresso|candy|bubblegum|cherry|honey|summer|vacation|watermelon)\b/i, 'pop-bucket'],
      [/\b(butterfl\w*|fly|flying|wings|dream|dreams|fairy|flower|flowers|levitat\w*|spring)\b/i, 'pop-butterflies']
    ],
    extras: { light: ['pastel cat-ear headband', 'cherry earrings', 'rainbow bandana'], dark: ['neon visor', 'chrome face gems', 'glowing LED crown'] },
    lib: [
      ["k4iLtp2y1ts","Shake It Off","Taylor Swift","Taylor_Swift_-_Shake_It_Off_Official_Music_Video","hit"],
      ["TUVcZfQe-Kw","Levitating","Dua Lipa","Dua_Lipa_-_Levitating_Featuring_DaBaby_Official_Music_Video","hit"],
      ["H5v3kku4y6Q","As It Was","Harry Styles","Harry_Styles_-_As_It_Was_Official_Video","hit"],
      ["QGJuMBdaqIw","Firework","Katy Perry","Katy_Perry_-_Firework_Official_Music_Video","hit"],
      ["ZmDBbnmKpqQ","drivers license","Olivia Rodrigo","Olivia_Rodrigo_-_drivers_license_Official_Video","hit"],
      ["2Abk1jAONjw","Just Dance","Lady Gaga","Lady_Gaga_-_Just_Dance_Official_Music_Video_ft._Colby_O_Donis","hit"],
      ["ZbZSe6N_BXs","Happy","Pharrell Williams","Pharrell_Williams_-_Happy_Official_Video","hit"],
      ["gJLIiF15wjQ","Wannabe","Spice Girls","Spice_Girls_-_Wannabe_Official_Music_Video","hit"],
      ["M11SvDtPBhA","Party In The U.S.A.","Miley Cyrus","Miley_Cyrus_-_Party_In_The_U.S.A._Official_Video","hit"],
      ["KsXvSpMdlFo","Call Me Maybe","Carly Rae Jepsen","Carly_Rae_Jepsen_-_Call_Me_Maybe_OFFICIAL_VIDEO_HQ","hit"],
      ["ru0K8uYEZWw","Can't Stop The Feeling!","Justin Timberlake","Justin_Timberlake_-_CAN_T_STOP_THE_FEELING_from_DreamWorks_Animation_s_TROLLS","hit"],
      ["gdZLi9oWNZg","Dynamite","BTS","BTS_Dynamite_Official_MV","hit"],
      ["C-u5WLJ9Yk4","...Baby One More Time","Britney Spears","Britney_Spears_-_...Baby_One_More_Time_Official_Video","hit"],
      ["4m1EFMoRFvY","Single Ladies (Put a Ring on It)","Beyoncé","Beyonce_-_Single_Ladies_Put_a_Ring_on_It_Video_Version","hit"]
    ],
    media: 'media/pop/'
  };
});
