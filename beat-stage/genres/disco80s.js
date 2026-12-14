/* Beat Stage genre tab: 80s & Disco.
   Scenery: a synthwave sunset (striped sun, neon grid, palms), a club wall with a neon arch and chrome sign,
   a light-up dance floor in perspective with a backlit crowd, a spinning mirror ball that throws light specks,
   laser fans through haze, plus glitter and VHS overlays. Static layers are cached and rebuilt on theme change. */
(window.BEAT_GENRES = window.BEAT_GENRES || []).push(function (api) {
  'use strict';
  const { ctx, W, H, HOR, TAU, L, hs, col, fbm, vnoise, hash1, clamp, glint } = api;
  const PI = Math.PI;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const lerp = (a, b, f) => a + (b - a) * f;
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const mod = (v, m) => ((v % m) + m) % m;
  const hmix = (a, b, f) => a + (mod(b - a + 180, 360) - 180) * f;
  const on = (id) => api.fxOn(id);

  /* ---------- palette from the theme stops ---------- */
  let P = null, dirty = true;
  function readPalette() {
    const st = (api.stops && api.stops.length) ? api.stops : [[315, 80], [275, 65], [185, 80]];
    const g = (i) => ({ h: st[i % st.length][0], s: Math.max(55, st[i % st.length][1]) });
    let warm = st[0][0], wd = 999;
    for (const s of st) { const d = Math.abs(mod(s[0] - 25 + 180, 360) - 180); if (d < wd) { wd = d; warm = s[0]; } }
    const c = st.length > 2 ? g(2) : { h: mod(st[0][0] + 150, 360), s: 75 };
    P = { dark: !!api.dark, a: g(0), b: g(1 % st.length), c, warm: wd < 70 ? warm : 18 };
    if (st.length === 1) P.b = { h: mod(P.a.h + 40, 360), s: P.a.s };
  }
  const PK = () => [P.a, P.b, P.c];
  const neon = (k, l, a) => { const p = PK()[mod(k, 3)]; return hs(p.h, p.s, l, a); };

  /* ---------- geometry shared by the scenes ---------- */
  const FF = 330, TL = 0.65, Z0 = 0.8, NR = 14;           // dance floor: focal length, tile size, nearest depth, rows
  const zN = (r) => Z0 + r * TL, zF = (r) => Z0 + (r + 1) * TL;
  const py = (z) => HOR + FF / z, px = (X, z) => W / 2 + X * FF / z;
  const WB = py(zF(NR - 1));                              // where the back wall meets the floor
  const BALL = { x: W * 0.82, y: 118, r: 58 };
  const SUN = { x: W / 2, y: HOR - 64, r: 150 };

  /* ---------- cached layers ---------- */
  const SKY = mk(W, H), MOUNT = mk(W, HOR + 4), PALMS = mk(W, H), WALL = mk(W, H), FLOORB = mk(W, H), SIGN = mk(520, 190);
  const SUNC = mk(SUN.r * 2 + 4, SUN.r + (HOR - SUN.y) + 2);
  const GLOW = [mk(64, 64), mk(64, 64), mk(64, 64)], GLOWW = mk(64, 64), SCAN = mk(W, H), BEAM = [mk(512, 24), mk(512, 24), mk(512, 24)];
  let HAZE = null;
  const BR = 58, BS = BR * 2 + 8, NLAT = 14, NLON = 28, PER = 7, SUB = 4, NFR = PER * SUB, PERIOD = PER * TAU / NLON;
  let BALLFR = [];

  function glowSprite(c, h, s, l) {
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (h == null) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
    else { gr.addColorStop(0, hs(h, s, 92, 1)); gr.addColorStop(0.3, hs(h, s, l, 0.6)); gr.addColorStop(1, hs(h, s, l, 0)); }
    g.clearRect(0, 0, 64, 64); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }

  function buildSky() {
    const g = SKY.getContext('2d'), d = P.dark;
    const gr = g.createLinearGradient(0, 0, 0, HOR);
    if (d) {
      gr.addColorStop(0, hs(P.b.h, 70, 5)); gr.addColorStop(0.45, hs(hmix(P.b.h, P.a.h, 0.5), 60, 13));
      gr.addColorStop(0.8, hs(P.a.h, 72, 30)); gr.addColorStop(1, hs(P.warm + 12, 92, 56));
    } else {
      gr.addColorStop(0, hs(P.b.h, 50, 70)); gr.addColorStop(0.5, hs(P.a.h, 62, 82));
      gr.addColorStop(0.85, hs(P.warm + 16, 88, 84)); gr.addColorStop(1, hs(P.warm + 28, 95, 89));
    }
    g.fillStyle = gr; g.fillRect(0, 0, W, HOR + 1);
    /* long thin synthwave cloud streaks */
    for (let i = 0; i < 16; i++) {
      const y = HOR * (0.18 + hash1(i, 301) * 0.62), w = 220 + hash1(i, 302) * 520, h = 3 + hash1(i, 303) * 9, x = hash1(i, 304) * (W + 300) - 150;
      const cg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0), cc = d ? hs(hmix(P.a.h, P.warm, y / HOR), 70, 30 + y / HOR * 25) : hs(0, 0, 100);
      const a = d ? 0.35 : 0.55;
      cg.addColorStop(0, hs(0, 0, 0, 0)); cg.addColorStop(0.5, cc); cg.addColorStop(1, hs(0, 0, 0, 0));
      g.globalAlpha = a * (0.5 + hash1(i, 305) * 0.5); g.fillStyle = cg;
      g.beginPath(); g.ellipse(x, y, w / 2, h, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    const fl = g.createLinearGradient(0, HOR, 0, H);
    if (d) { fl.addColorStop(0, hs(P.a.h, 60, 14)); fl.addColorStop(0.12, hs(P.b.h, 60, 7)); fl.addColorStop(1, hs(P.b.h, 55, 3)); }
    else { fl.addColorStop(0, hs(P.warm + 20, 70, 80)); fl.addColorStop(0.15, hs(P.b.h, 40, 70)); fl.addColorStop(1, hs(P.b.h, 38, 52)); }
    g.fillStyle = fl; g.fillRect(0, HOR, W, H - HOR);
  }

  function buildMountains() {
    const g = MOUNT.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, MOUNT.width, MOUNT.height);
    const ranges = [{ amp: 150, seed: 61, sc: 170, l: d ? 16 : 66, s: d ? 50 : 35, haze: 1 }, { amp: 95, seed: 83, sc: 120, l: d ? 8 : 52, s: d ? 55 : 38, haze: 0 }];
    for (const R of ranges) {
      const ridge = (x) => {
        const e = 0.1 + 0.9 * smooth(0.18, 0.85, Math.abs(x - W / 2) / (W / 2));
        const n = fbm(x / R.sc, R.seed, 5), sharp = Math.abs(vnoise(x / (R.sc * 0.35), R.seed + 9) - 0.5) * 2;
        return HOR - e * R.amp * (0.35 + n * 0.9 + sharp * 0.25);
      };
      const top = HOR - R.amp * 1.5;
      const gr = g.createLinearGradient(0, top, 0, HOR);
      gr.addColorStop(0, hs(P.b.h, R.s, R.l + (d ? 6 : 4))); gr.addColorStop(1, hs(hmix(P.b.h, P.a.h, 0.4), R.s, R.l * (d ? 0.7 : 0.92)));
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, HOR + 2);
      for (let x = 0; x <= W; x += 3) g.lineTo(x, ridge(x));
      g.lineTo(W, HOR + 2); g.closePath(); g.fill();
      /* soft gullies */
      g.save(); g.clip(); g.globalAlpha = d ? 0.18 : 0.12; g.strokeStyle = d ? hs(P.a.h, 70, 45) : hs(P.b.h, 30, 90); g.lineWidth = 1;
      for (let i = 0; i < 70; i++) {
        const x = hash1(i, R.seed + 40) * W, y0 = ridge(x);
        g.beginPath(); g.moveTo(x, y0 + 2); g.quadraticCurveTo(x + (hash1(i, R.seed + 41) - 0.5) * 40, (y0 + HOR) / 2, x + (hash1(i, R.seed + 42) - 0.5) * 70, HOR); g.stroke();
      }
      g.restore();
      /* haze at the foot of the range */
      const hz = g.createLinearGradient(0, HOR - 60, 0, HOR);
      hz.addColorStop(0, hs(P.warm, 80, d ? 40 : 85, 0)); hz.addColorStop(1, hs(P.warm, 80, d ? 40 : 86, R.haze ? 0.5 : 0.25));
      g.fillStyle = hz; g.fillRect(0, HOR - 60, W, 62);
      /* neon rim on the near range */
      if (!R.haze) {
        g.beginPath(); for (let x = 0; x <= W; x += 3) { const y = ridge(x); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
        g.strokeStyle = neon(0, d ? 62 : 55, d ? 0.25 : 0.2); g.lineWidth = 6; g.stroke();
        g.strokeStyle = neon(0, d ? 72 : 60, d ? 0.85 : 0.6); g.lineWidth = 1.4; g.stroke();
      }
    }
  }

  function palm(g, x0, y0, hgt, lean, seed, fill, rim) {
    const tx = x0 + lean * hgt, ty = y0 - hgt;
    /* tapered trunk */
    const pts = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([x0 + lean * hgt * (u * u * 0.6 + u * 0.4) + Math.sin(u * 3 + seed) * 6, y0 - hgt * u, lerp(hgt * 0.045, hgt * 0.022, u)]); }
    g.fillStyle = fill; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0] - p[2], p[1]) : g.moveTo(p[0] - p[2], p[1])));
    for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + pts[i][2], pts[i][1]);
    g.closePath(); g.fill();
    g.strokeStyle = rim; g.lineWidth = 1;
    for (let i = 1; i < 20; i++) { const p = pts[i]; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(p[0] - p[2], p[1]); g.quadraticCurveTo(p[0], p[1] + 3, p[0] + p[2], p[1]); g.stroke(); }
    g.globalAlpha = 1;
    /* fronds with leaflets */
    const n = 9;
    for (let k = 0; k < n; k++) {
      const ang = -PI / 2 + (k / (n - 1) - 0.5) * 3.6 + (hash1(k, seed) - 0.5) * 0.3, len = hgt * (0.34 + hash1(k, seed + 1) * 0.14);
      const droop = 0.9 + Math.abs(Math.cos(ang)) * 0.8;
      const ex = tx + Math.cos(ang) * len, ey = ty + Math.sin(ang) * len * 0.6 + len * 0.35 * droop;
      const cx = tx + Math.cos(ang) * len * 0.55, cy = ty + Math.sin(ang) * len * 0.75 - len * 0.12;
      g.strokeStyle = fill; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
      g.beginPath();
      for (let j = 1; j <= 16; j++) {
        const u = j / 17, qx = (1 - u) * (1 - u) * tx + 2 * (1 - u) * u * cx + u * u * ex, qy = (1 - u) * (1 - u) * ty + 2 * (1 - u) * u * cy + u * u * ey;
        const dx = 2 * (1 - u) * (cx - tx) + 2 * u * (ex - cx), dy = 2 * (1 - u) * (cy - ty) + 2 * u * (ey - cy), dl = Math.hypot(dx, dy) || 1;
        const nx = -dy / dl, ny = dx / dl, ll = len * 0.2 * Math.sin(u * PI) + 3;
        for (const sd of [-1, 1]) { g.moveTo(qx, qy); g.quadraticCurveTo(qx + nx * ll * sd * 0.6 + dx / dl * ll * 0.3, qy + ny * ll * sd * 0.6 + ll * 0.25, qx + nx * ll * sd + dx / dl * ll * 0.5, qy + ny * ll * sd + ll * 0.7); }
      }
      g.lineWidth = 2.2; g.stroke();
    }
    g.fillStyle = fill; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(tx + (k - 1.5) * 6, ty + 8 + (k % 2) * 4, 6, 0, TAU); g.fill(); }
  }
  function buildPalms() {
    const g = PALMS.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, W, H);
    const fill = d ? hs(P.b.h, 50, 4) : hs(P.b.h, 45, 24), far = d ? hs(P.b.h, 45, 9) : hs(P.b.h, 30, 46), rim = d ? neon(0, 55, 1) : hs(P.warm, 80, 70);
    palm(g, 250, HOR + 30, 250, 0.12, 5, far, rim);
    palm(g, 1010, HOR + 34, 230, -0.1, 9, far, rim);
    palm(g, 70, H * 0.9, 470, 0.22, 1, fill, rim);
    palm(g, 1215, H * 0.93, 520, -0.24, 3, fill, rim);
    palm(g, 1120, H * 0.97, 360, -0.08, 7, fill, rim);
  }

  function buildWall() {
    const g = WALL.getContext('2d'), d = P.dark;
    const gr = g.createLinearGradient(0, 0, 0, WB);
    if (d) { gr.addColorStop(0, hs(P.b.h, 50, 3)); gr.addColorStop(0.6, hs(P.b.h, 55, 8)); gr.addColorStop(1, hs(hmix(P.b.h, P.a.h, 0.5), 55, 14)); }
    else { gr.addColorStop(0, hs(P.b.h, 30, 80)); gr.addColorStop(0.7, hs(P.b.h, 38, 88)); gr.addColorStop(1, hs(P.a.h, 45, 90)); }
    g.fillStyle = gr; g.fillRect(0, 0, W, WB + 1);
    /* quilted acoustic panels */
    g.globalAlpha = d ? 0.25 : 0.18;
    for (let x = 0; x < W; x += 64) for (let y = 0; y < WB; y += 64) {
      const pg = g.createRadialGradient(x + 26, y + 24, 2, x + 32, y + 32, 46);
      pg.addColorStop(0, d ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.7)'); pg.addColorStop(1, d ? 'rgba(0,0,0,0.5)' : 'rgba(80,60,120,0.25)');
      g.fillStyle = pg; g.fillRect(x + 1, y + 1, 62, 62);
    }
    g.globalAlpha = 1;
    if (!d) {
      /* roller-rink mural stripes */
      const ys = [WB - 120, WB - 92, WB - 64];
      ys.forEach((y, i) => { g.fillStyle = neon(i, 70, 0.85); g.fillRect(0, y, W, 22); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, y, W, 2); });
    }
    /* velvet drapes on both sides */
    for (const side of [0, 1]) {
      const x0 = side ? W - 150 : 0;
      for (let k = 0; k < 9; k++) {
        const fx = x0 + k * 17 + (side ? 0 : 0), fw = 22;
        const dg = g.createLinearGradient(fx, 0, fx + fw, 0), l = d ? 10 : 50;
        dg.addColorStop(0, hs(P.a.h, 65, l * 0.5)); dg.addColorStop(0.45, hs(P.a.h, 70, l + (d ? 12 : 16))); dg.addColorStop(1, hs(P.a.h, 65, l * 0.45));
        g.fillStyle = dg; g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx + fw, 0);
        g.quadraticCurveTo(fx + fw + 4 * (side ? -1 : 1), WB * 0.6, fx + fw + (side ? -6 : 6), WB + 2); g.lineTo(fx + (side ? -6 : 6), WB + 2); g.closePath(); g.fill();
      }
      const sh = g.createLinearGradient(side ? W - 150 : 150, 0, side ? W - 190 : 190, 0);
      sh.addColorStop(0, 'rgba(0,0,0,' + (d ? 0.5 : 0.15) + ')'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.fillRect(side ? W - 190 : 150, 0, 40, WB);
    }
    /* valance across the top */
    const vg = g.createLinearGradient(0, 0, 0, 34); vg.addColorStop(0, hs(P.a.h, 60, d ? 6 : 40)); vg.addColorStop(1, hs(P.a.h, 65, d ? 16 : 58));
    g.fillStyle = vg; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 22);
    for (let x = W; x >= 0; x -= 40) g.quadraticCurveTo(x - 20, 40, x - 40, 22);
    g.closePath(); g.fill();
    g.fillStyle = d ? hs(P.b.h, 50, 4) : hs(P.b.h, 30, 60); g.fillRect(0, WB, W, H - WB);
  }

  function buildFloorBase() {
    const g = FLOORB.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, WB, 0, H);
    bg.addColorStop(0, d ? hs(P.b.h, 40, 10) : hs(P.b.h, 25, 72)); bg.addColorStop(1, d ? hs(P.b.h, 40, 3) : hs(P.b.h, 25, 55));
    g.fillStyle = bg; g.fillRect(0, WB, W, H - WB);
    g.lineJoin = 'round';
    for (let r = 0; r < NR; r++) {
      const a = zN(r), b = zF(r), y0 = py(a), y1 = py(b), cm = Math.ceil(640 * b / FF / TL) + 1;
      for (let c = -cm; c <= cm; c++) {
        const X0 = (c - 0.5) * TL, X1 = (c + 0.5) * TL, k = mod(c + r, 3), v = hash1(r * 131 + c, 77);
        const xa = px(X0, a), xb = px(X1, a), xc = px(X1, b), xd = px(X0, b);
        if (Math.max(xa, xb) < -10 && Math.max(xc, xd) < -10) continue;
        if (Math.min(xa, xb) > W + 10 && Math.min(xc, xd) > W + 10) continue;
        const tg = g.createLinearGradient(0, y1, 0, y0), p = PK()[k];
        tg.addColorStop(0, d ? hs(p.h, 45, 9 + v * 5) : hs(p.h, 35, 80 + v * 6)); tg.addColorStop(1, d ? hs(p.h, 40, 4 + v * 3) : hs(p.h, 30, 70 + v * 6));
        g.fillStyle = tg; g.beginPath(); g.moveTo(xa, y0); g.lineTo(xb, y0); g.lineTo(xc, y1); g.lineTo(xd, y1); g.closePath(); g.fill();
        g.strokeStyle = d ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.9)'; g.lineWidth = Math.max(0.6, 7 / a); g.stroke();
      }
    }
    /* glossy sheen and depth haze near the back */
    const sh = g.createLinearGradient(0, WB, 0, WB + 90);
    sh.addColorStop(0, d ? hs(P.a.h, 60, 30, 0.35) : 'rgba(255,255,255,0.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.fillRect(0, WB, W, 90);
  }

  function buildSign(fontOk) {
    const g = SIGN.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, SIGN.width, SIGN.height);
    g.save(); g.translate(SIGN.width / 2, SIGN.height / 2 + 6); g.transform(1, 0, -0.16, 1, 0, 0);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = fontOk ? "78px 'Audiowide', sans-serif" : "bold italic 74px 'Arial Black', sans-serif";
    /* neon glow halo */
    g.shadowColor = neon(0, 60, 1); g.shadowBlur = 26;
    g.fillStyle = neon(0, 55, d ? 0.9 : 0.6); g.fillText('DISCO', 0, 0);
    g.shadowBlur = 0;
    /* chrome face: sky, hard horizon line, warm ground */
    const cg = g.createLinearGradient(0, -38, 0, 38);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.3, hs(200, 80, 82)); cg.addColorStop(0.49, hs(225, 60, 40)); cg.addColorStop(0.5, hs(250, 60, 14));
    cg.addColorStop(0.56, hs(P.a.h, 80, 45)); cg.addColorStop(0.8, hs(P.warm + 20, 95, 72)); cg.addColorStop(1, '#fff6dc');
    g.lineWidth = 3; g.strokeStyle = hs(P.b.h, 60, d ? 20 : 25); g.strokeText('DISCO', 0, 0);
    g.fillStyle = cg; g.fillText('DISCO', 0, 0);
    g.globalAlpha = 0.8; g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.strokeText('DISCO', -1, -1); g.globalAlpha = 1;
    g.restore();
  }

  function buildBall() {
    BALLFR = [];
    for (let f = 0; f < NFR; f++) {
      const c = mk(BS, BS), g = c.getContext('2d'), cx = BS / 2, cy = BS / 2, rot = f / NFR * PERIOD;
      g.fillStyle = '#0c0c14'; g.beginPath(); g.arc(cx, cy, BR, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(cx, cy, BR, 0, TAU); g.clip();
      g.lineWidth = 0.8; g.strokeStyle = 'rgba(10,8,20,0.75)';
      for (let i = 0; i < NLAT; i++) {
        const p0 = -PI / 2 + i / NLAT * PI, p1 = p0 + PI / NLAT, pc = (p0 + p1) / 2;
        for (let j = 0; j < NLON; j++) {
          const t0 = j / NLON * TAU + rot, t1 = t0 + TAU / NLON, tc = (t0 + t1) / 2;
          if (Math.cos(tc) < -0.2) continue;
          const nx = Math.cos(pc) * Math.sin(tc), ny = Math.sin(pc), nz = Math.cos(pc) * Math.cos(tc);
          const spec = Math.pow(Math.max(0, -0.45 * nx - 0.5 * ny + 0.74 * nz), 14);
          const id = i * 37 + (j % PER) * 11, e = hash1(id, 7), e2 = hash1(id, 9);
          const lt = clamp(14 + e * 52 * (0.35 + 0.65 * Math.max(0, nz)) + spec * 70, 6, 98);
          const tint = e2 > 0.72 ? PK()[Math.floor(e2 * 30) % 3] : null;
          g.fillStyle = tint ? hs(tint.h, tint.s * 0.8, lt) : hs(225, 10, lt);
          const q = (p, t) => [cx + BR * Math.cos(p) * Math.sin(t), cy + BR * Math.sin(p)];
          const A = q(p0, t0), B = q(p0, t1), C = q(p1, t1), D = q(p1, t0);
          g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath(); g.fill(); g.stroke();
        }
      }
      const sh = g.createRadialGradient(cx - BR * 0.35, cy - BR * 0.4, BR * 0.2, cx, cy, BR);
      sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,0.55)');
      g.fillStyle = sh; g.fillRect(0, 0, BS, BS);
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, BR - 0.5, PI * 1.05, PI * 1.6); g.stroke();
      BALLFR.push(c);
    }
  }

  /* a laser beam sprite: hot core, coloured glow, fading with distance */
  function buildBeam(c, p, d) {
    const g = c.getContext('2d'), w = c.width, h = c.height;
    g.clearRect(0, 0, w, h);
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, hs(p.h, p.s, 55, 0)); v.addColorStop(0.36, hs(p.h, p.s, 55, d ? 0.16 : 0.2)); v.addColorStop(0.47, hs(p.h, p.s, d ? 65 : 52, d ? 0.75 : 0.85));
    v.addColorStop(0.5, d ? 'rgba(255,255,255,0.95)' : hs(p.h, p.s, 60, 1)); v.addColorStop(0.53, hs(p.h, p.s, d ? 65 : 52, d ? 0.75 : 0.85)); v.addColorStop(0.64, hs(p.h, p.s, 55, d ? 0.16 : 0.2)); v.addColorStop(1, hs(p.h, p.s, 55, 0));
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(0.6, 'rgba(0,0,0,0.6)'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }
  function buildHaze() {
    const w = 160, h = 90, c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = fbm(x / 26 + fbm(y / 30, 3, 3) * 1.5, 11 + Math.floor(y / 6) * 0, 4) * 0.7 + fbm((x + y * 1.7) / 18, 23, 3) * 0.5;
      const v = clamp((n - 0.35) * 1.6, 0, 1), i = (y * w + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(v * 255 * (0.4 + 0.6 * (y / h)));
    }
    g.putImageData(im, 0, 0); HAZE = c;
  }

  function buildScan() {
    const g = SCAN.getContext('2d'), d = P.dark;
    g.clearRect(0, 0, W, H);
    g.fillStyle = d ? 'rgba(0,0,0,0.22)' : 'rgba(40,0,60,0.07)';
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    const l = g.createLinearGradient(0, 0, 80, 0); l.addColorStop(0, neon(0, 60, 0.22)); l.addColorStop(1, neon(0, 60, 0));
    g.fillStyle = l; g.fillRect(0, 0, 80, H);
    const r = g.createLinearGradient(W, 0, W - 80, 0); r.addColorStop(0, neon(2, 60, 0.22)); r.addColorStop(1, neon(2, 60, 0));
    g.fillStyle = r; g.fillRect(W - 80, 0, 80, H);
  }

  let fontOk = false, fontPoll = 0, signDirty = true;
  function pollFont() {
    if (fontOk || typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
    if (--fontPoll > 0) return; fontPoll = 45;
    try { document.fonts.load("78px 'Audiowide'").then((list) => { if (list && list.length && !fontOk) { fontOk = true; signDirty = true; } }).catch(() => {}); } catch (e) { /* ignore */ }
  }
  function ensure() {
    if (dirty || !P) {
      readPalette();
      buildSky(); buildMountains(); buildPalms(); buildWall(); buildFloorBase(); buildScan(); buildBall();
      PK().forEach((p, i) => { glowSprite(GLOW[i], p.h, p.s, 60); buildBeam(BEAM[i], p, P.dark); }); glowSprite(GLOWW, null);
      if (!HAZE) buildHaze();
      dirty = false; signDirty = true;
    }
    pollFont();
    if (signDirty) { buildSign(fontOk); signDirty = false; }
  }

  /* ---------- live state ---------- */
  let beatN = 0, pat = 0, ballRot = 0, gridScroll = 0, laserT = 0, flash = 0;
  const BRT = new Float32Array(NR * 101);
  const STARS = Array.from({ length: 140 }, (_, i) => ({ x: hash1(i, 501) * W, y: Math.pow(hash1(i, 502), 1.7) * HOR * 0.8, r: 0.4 + hash1(i, 503) * 1.2, p: hash1(i, 504) * TAU }));
  const SPECKS = Array.from({ length: 110 }, (_, i) => ({ th: hash1(i, 601) * TAU, ph: -0.25 + Math.pow(hash1(i, 602), 0.8) * 1.6, s: 0.7 + hash1(i, 603) * 0.7, k: i % 5 === 0 ? 1 + (i % 3) : 0 }));
  const CROWD = Array.from({ length: 13 }, (_, i) => {
    const z = 5.2 + hash1(i, 701) * 3.2, side = i % 2 ? 1 : -1, X = side * (0.9 + hash1(i, 702) * 5.6) * z / 8;
    return { z, X, ph: hash1(i, 703) * TAU, afro: hash1(i, 704) > 0.55, up: hash1(i, 705) > 0.5, spd: 0.8 + hash1(i, 706) * 0.5 };
  }).sort((a, b) => b.z - a.z);
  const glit = [];

  /* ---------- backdrop ---------- */
  function backdrop(t, dt) {
    ensure();
    const I = api.I, d = P.dark;
    if (on('sunset')) {
      ctx.drawImage(SKY, 0, 0);
      if (d) {
        ctx.fillStyle = '#fff';
        for (const s of STARS) {
          ctx.globalAlpha = clamp((0.5 + 0.5 * Math.sin(t * (1.2 + s.r) + s.p)) * (0.35 + L.treble * 0.6) * (1 - s.y / HOR * 1.1), 0, 1);
          ctx.fillRect(s.x, s.y, s.r * 1.4, s.r * 1.4);
        }
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.drawImage(WALL, 0, 0);
      drawArch(t, I, 1, 0);
      drawSign(t, I);
    }
  }

  function drawArch(t, I, alpha, mirror) {
    const d = P.dark, cx = W / 2, cy = WB, n = 5;
    ctx.save();
    if (mirror) { ctx.translate(0, cy); ctx.scale(1, -0.32); ctx.translate(0, -cy); }
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over'; ctx.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const r = 250 + k * 34, ph = mod(t * 0.9 - k * 0.22, 1), puls = 0.55 + 0.45 * Math.sin(t * 2 + k) * 0.3 + L.bass * 0.45 * I + (k === mod(beatN, n) ? L.beat * 0.5 : 0);
      ctx.beginPath(); ctx.arc(cx, cy, r, PI, TAU);
      ctx.strokeStyle = neon(k, d ? 50 : 62, (d ? 0.16 : 0.18) * puls * alpha); ctx.lineWidth = 16; ctx.stroke();
      ctx.strokeStyle = neon(k, d ? 62 : 58, (d ? 0.75 : 0.8) * clamp(puls, 0.3, 1) * alpha); ctx.lineWidth = 3.2; ctx.stroke();
      if (!mirror) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * puls * alpha).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.stroke(); }
      void ph;
    }
    if (!mirror) {
      /* chase bulbs around the outer arch */
      const R = 250 + n * 34 + 4, nb = 46;
      for (let b = 0; b <= nb; b++) {
        const a = PI + b / nb * PI, lit = mod(b - t * 9, 6) < 2 || L.beat > 0.7;
        ctx.fillStyle = lit ? 'rgba(255,240,200,' + (0.9 * alpha).toFixed(3) + ')' : hs(45, 60, d ? 30 : 60, 0.6 * alpha);
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, lit ? 3.2 : 2.4, 0, TAU); ctx.fill();
        if (lit && d) ctx.drawImage(GLOWW, cx + Math.cos(a) * R - 9, cy + Math.sin(a) * R - 9, 18, 18);
      }
    }
    ctx.restore();
  }

  function drawSign(t, I) {
    const x = W * 0.165 - SIGN.width / 2, y = 150 - SIGN.height / 2, d = P.dark;
    const flick = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
    ctx.save(); ctx.globalAlpha = flick; ctx.drawImage(SIGN, x, y);
    if (d) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(L.bass * 0.35 * I + L.beat * 0.2, 0, 0.6); ctx.drawImage(SIGN, x, y); }
    ctx.restore();
  }

  /* ---------- fx: synthwave sunset ---------- */
  function fxSunset(t, dt) {
    const I = api.I, d = P.dark;
    /* sun with scrolling stripes, rendered into a small buffer */
    const g = SUNC.getContext('2d'), R = SUN.r, ox = SUNC.width / 2, oy = R + 1;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SUNC.width, SUNC.height);
    const sg = g.createLinearGradient(0, 0, 0, SUNC.height);
    sg.addColorStop(0, hs(52, 100, d ? 66 : 70)); sg.addColorStop(0.45, hs(P.warm + 10, 100, d ? 60 : 66)); sg.addColorStop(1, hs(P.a.h, 90, d ? 55 : 64));
    g.fillStyle = sg; g.beginPath(); g.arc(ox, oy, R, 0, TAU); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    const off = mod(t * (14 + L.bass * 30 * I), 22);
    for (let y = oy - R * 0.15 + off - 22; y < SUNC.height; y += 22) {
      const f = clamp((y - (oy - R * 0.15)) / (SUNC.height - (oy - R * 0.15)), 0, 1), th = 1 + f * 11;
      if (y + th > oy - R * 0.15) g.fillRect(0, y, SUNC.width, th);
    }
    const sx = SUN.x - ox, sy = SUN.y - oy;
    const bloom = R * (2.6 + L.bass * 0.8 * I + L.beat * 0.3);
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    const bl = ctx.createRadialGradient(SUN.x, SUN.y, R * 0.5, SUN.x, SUN.y, bloom);
    bl.addColorStop(0, hs(P.warm + 10, 95, 60, d ? 0.5 : 0.45)); bl.addColorStop(0.4, hs(P.a.h, 90, 55, d ? 0.16 : 0.18)); bl.addColorStop(1, hs(P.a.h, 90, 50, 0));
    ctx.fillStyle = bl; ctx.fillRect(SUN.x - bloom, SUN.y - bloom, bloom * 2, Math.min(bloom * 2, HOR + 40 - (SUN.y - bloom)));
    ctx.restore();
    ctx.drawImage(SUNC, sx, sy);
    ctx.drawImage(MOUNT, 0, 0);
    /* neon grid floor */
    gridScroll = mod(gridScroll + dt * (0.6 + L.bass * 1.6 * I + L.beat * 0.4), 1);
    const Fg = 250, hor = new Path2D(), ver = new Path2D();
    for (let k = 0; k < 40; k++) {
      const z = 0.55 + (k - gridScroll) * 0.9; if (z <= 0.3) continue;
      const y = HOR + Fg / z; if (y > H + 2) continue;
      hor.moveTo(0, y); hor.lineTo(W, y);
    }
    for (let X = -40; X <= 40; X++) { ver.moveTo(W / 2 + X * Fg / 40, HOR + Fg / 40); ver.lineTo(W / 2 + X * Fg / 0.35, HOR + Fg / 0.35); }
    ctx.save();
    ctx.beginPath(); ctx.rect(0, HOR + 1, W, H - HOR); ctx.clip();
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over'; ctx.lineCap = 'round';
    const pul = 0.6 + L.bass * 0.4 * I + L.beat * 0.3;
    ctx.strokeStyle = neon(0, d ? 50 : 55, (d ? 0.22 : 0.18) * pul); ctx.lineWidth = 5; ctx.stroke(hor); ctx.stroke(ver);
    ctx.strokeStyle = neon(0, d ? 68 : 52, (d ? 0.85 : 0.7) * Math.min(1, pul)); ctx.lineWidth = 1.3; ctx.stroke(hor); ctx.stroke(ver);
    /* fade the grid into haze at the horizon */
    const hz = ctx.createLinearGradient(0, HOR, 0, HOR + 70);
    ctx.globalCompositeOperation = 'source-over';
    hz.addColorStop(0, d ? hs(P.a.h, 70, 30, 0.95) : hs(P.warm + 20, 80, 86, 0.95)); hz.addColorStop(1, d ? hs(P.a.h, 70, 30, 0) : hs(P.warm + 20, 80, 86, 0));
    ctx.fillStyle = hz; ctx.fillRect(0, HOR, W, 70);
    /* sun reflection streak */
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    ctx.globalAlpha = (d ? 0.35 : 0.3) * (0.7 + L.bass * 0.3);
    ctx.drawImage(GLOW[0], SUN.x - 110, HOR - 10, 220, 300);
    ctx.globalAlpha = 1;
    ctx.restore();
    /* horizon line */
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    ctx.fillStyle = hs(P.warm + 20, 100, 75, d ? 0.7 : 0.6); ctx.fillRect(0, HOR - 1, W, 2); ctx.restore();
    ctx.drawImage(PALMS, 0, 0);
  }

  /* ---------- fx: light-up dance floor with a backlit crowd ---------- */
  const tg = [0, 0];
  function tileTarget(r, c, t) {
    const p = mod(pat, 4);
    if (p === 0) { tg[0] = ((c + r + beatN) & 1) ? 1 : 0; tg[1] = mod(r + (beatN >> 1), 3); }
    else if (p === 1) { const dd = Math.hypot(c * 0.8, r - 4); tg[0] = mod(dd - t * 5, 5) < 1.6 ? 1 : 0; tg[1] = mod(Math.floor(dd / 5 - t * 0.5), 3); }
    else if (p === 2) { const v = c - r + t * 7; tg[0] = mod(v, 8) < 2.4 ? 1 : 0; tg[1] = mod(Math.floor(v / 8), 3); }
    else { const hh = hash1(r * 101 + c, beatN * 7 + 3); tg[0] = hh > 0.7 ? 1 : 0; tg[1] = Math.floor(hh * 9) % 3; }
    return tg;
  }
  function fxFloor(t, dt) {
    const I = api.I, d = P.dark;
    ctx.drawImage(FLOORB, 0, 0);
    /* reflection of the neon arch in the glossy floor */
    if (!on('sunset')) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, WB, W, H - WB); ctx.clip(); drawArch(t, I, 0.35, 1); ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    const decay = dt * 3.2, NB = 6;
    const paths = []; for (let i = 0; i < 3 * NB; i++) paths.push(new Path2D());
    const glows = [];
    for (let r = 0; r < NR; r++) {
      const a = zN(r), b = zF(r), y0 = py(a), y1 = py(b), cm = Math.min(50, Math.ceil(640 * b / FF / TL) + 1);
      const front = y0 > 560 ? 0.55 : 1, depth = 1 - r / NR * 0.35;
      for (let c = -cm; c <= cm; c++) {
        const X0 = (c - 0.5) * TL, X1 = (c + 0.5) * TL, xa = px(X0, a), xb = px(X1, a), xc = px(X1, b), xd = px(X0, b);
        if (Math.max(xb, xc) < 0 || Math.min(xa, xd) > W) continue;
        const idx = r * 101 + c + 50; tileTarget(r, c, t);
        const target = tg[0] ? (0.5 + 0.5 * L.beat) * (0.55 + 0.45 * I) + flash * 0.2 : 0.03 + L.treble * 0.06;
        const br = BRT[idx] = Math.max(target, BRT[idx] - decay);
        if (br < 0.05) continue;
        const al = clamp(br * front * depth, 0, 1), lv = Math.min(NB - 1, Math.floor(al * NB)), pth = paths[tg[1] * NB + lv];
        pth.moveTo(xa + 1, y0 - 0.5); pth.lineTo(xb - 1, y0 - 0.5); pth.lineTo(xc - 0.5, y1 + 0.5); pth.lineTo(xd + 0.5, y1 + 0.5); pth.closePath();
        if (br > 0.55 && xb - xa > 14) glows.push((xa + xb + xc + xd) / 4, (y0 + y1) / 2, (xb - xa) * 1.25, (y0 - y1) * 1.7, al, tg[1]);
      }
    }
    for (let k = 0; k < 3; k++) {
      const p = PK()[k];
      for (let lv = 0; lv < NB; lv++) { const al = (lv + 0.5) / NB; ctx.fillStyle = d ? hs(p.h, p.s, 38, al * 0.85) : hs(p.h, p.s, 66, al * 0.8); ctx.fill(paths[k * NB + lv]); }
    }
    for (let i = 0; i < glows.length; i += 6) {
      ctx.globalAlpha = clamp(glows[i + 4] * (d ? 0.7 : 0.5), 0, 1);
      ctx.drawImage(d ? GLOW[glows[i + 5]] : GLOWW, glows[i] - glows[i + 2] / 2, glows[i + 1] - glows[i + 3] / 2, glows[i + 2], glows[i + 3]);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    /* crowd silhouettes backlit by the floor */
    drawCrowd(t, I, d);
    /* keep the lyric band calm: darken the front of the floor */
    const fr = ctx.createLinearGradient(0, 520, 0, H);
    fr.addColorStop(0, d ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)'); fr.addColorStop(1, d ? 'rgba(0,0,0,0.45)' : hs(P.b.h, 30, 92, 0.35));
    ctx.fillStyle = fr; ctx.fillRect(0, 520, W, H - 520);
  }

  /* one dancer in unit space (feet at 0,0, height 1); returns [limbs to stroke, body to fill] */
  function dancer(c, t) {
    const h = 1, ph = c.ph + t * 2.6 * c.spd;
    const bob = Math.abs(Math.sin(ph)) * 0.035, sway = Math.sin(ph * 0.5) * 0.06;
    const hipX = sway, hipY = -0.47 - bob, nX = sway * 0.4, nY = -0.8 - bob;
    const shL = [nX - 0.1, nY + 0.04], shR = [nX + 0.1, nY + 0.04];
    const point = c.up && (Math.sin(ph * 0.5) > 0 || L.beat > 0.6);
    const hL = point ? [shL[0] - 0.05, shL[1] + 0.26] : [shL[0] - 0.16, shL[1] + 0.12 - Math.abs(Math.sin(ph)) * 0.15];
    const hR = point ? [shR[0] + 0.14, shR[1] - 0.32] : [shR[0] + 0.16, shR[1] + 0.12 - Math.abs(Math.cos(ph)) * 0.15];
    const lm = new Path2D(), bd = new Path2D();
    lm.moveTo(-0.09, 0); lm.quadraticCurveTo(hipX - 0.1 + sway * 0.6, -0.24, hipX - 0.04, hipY);
    lm.moveTo(0.09, 0); lm.quadraticCurveTo(hipX + 0.1, -0.24, hipX + 0.04, hipY);
    lm.moveTo(shL[0], shL[1]); lm.lineTo((shL[0] + hL[0]) / 2 - 0.02, (shL[1] + hL[1]) / 2 + 0.03); lm.lineTo(hL[0], hL[1]);
    lm.moveTo(shR[0], shR[1]); lm.lineTo((shR[0] + hR[0]) / 2 + 0.02, (shR[1] + hR[1]) / 2 + 0.03); lm.lineTo(hR[0], hR[1]);
    lm.moveTo(nX, nY + 0.02); lm.lineTo(nX, nY - 0.03);
    /* flared trousers, torso with wide collar, head */
    bd.moveTo(-0.15, 0); bd.lineTo(-0.04, 0); bd.lineTo(-0.08, -0.12); bd.closePath();
    bd.moveTo(0.15, 0); bd.lineTo(0.04, 0); bd.lineTo(0.08, -0.12); bd.closePath();
    bd.moveTo(shL[0] - 0.03, shL[1] - 0.015); bd.lineTo(shR[0] + 0.03, shR[1] - 0.015);
    bd.quadraticCurveTo(shR[0] + 0.02, (shR[1] + hipY) / 2, hipX + 0.1, hipY + 0.02); bd.lineTo(hipX - 0.1, hipY + 0.02);
    bd.quadraticCurveTo(shL[0] - 0.02, (shL[1] + hipY) / 2, shL[0] - 0.03, shL[1] - 0.015); bd.closePath();
    const hr = h * (c.afro ? 0.105 : 0.07), hx = nX + sway * 0.2, hy = nY - 0.08 - (c.afro ? hr * 0.25 : 0);
    bd.moveTo(hx + hr, hy); bd.arc(hx, hy, hr, 0, TAU);
    return [lm, bd];
  }
  function drawCrowd(t, I, d) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const refl = d ? hs(P.b.h, 40, 3) : hs(P.b.h, 40, 30), body = d ? hs(P.b.h, 45, 4) : hs(P.b.h, 40, 22);
    const rims = [0, 1, 2].map((k) => neon(k, d ? 60 : 70, 1));
    const pass = (m, x, y, col, a, lm, bd) => {
      ctx.setTransform(m, 0, 0, a < 0 ? -m : m, x, y); ctx.globalAlpha = Math.abs(a);
      ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 0.085; ctx.stroke(lm); ctx.fill(bd);
    };
    for (const c of CROWD) {
      const s = FF / c.z, x = W / 2 + c.X * s, y = py(c.z), m = s * 1.1, P2 = dancer(c, t);
      pass(m, x, y, refl, d ? -0.18 : -0.12, P2[0], P2[1]);
      pass(m, x - 1.2, y - 1.4, rims[mod(Math.floor(c.ph * 3), 3)], 0.75, P2[0], P2[1]);
      pass(m, x, y, body, 1, P2[0], P2[1]);
    }
    ctx.restore();
  }

  /* ---------- fx: mirror ball and its light specks ---------- */
  function drawBallAt(x, y, r, rot) {
    if (!BALLFR.length) return;
    const f = BALLFR[Math.floor(mod(rot, PERIOD) / PERIOD * NFR) % NFR], s = r / BR;
    ctx.drawImage(f, x - BS / 2 * s, y - BS / 2 * s, BS * s, BS * s);
  }
  function fxBall(t, dt) {
    const I = api.I, d = P.dark, { x, y, r } = BALL;
    ballRot += dt * (0.25 + L.bass * 0.9 * I + L.beat * 0.6 * I);
    ctx.save();
    /* spotlight beam hitting the ball */
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    const bm = ctx.createLinearGradient(W, 0, x, y);
    bm.addColorStop(0, 'rgba(255,255,255,' + (d ? 0.0 : 0.0) + ')'); bm.addColorStop(1, 'rgba(255,250,235,' + (d ? 0.14 : 0.22) + ')');
    ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(W + 10, -30); ctx.lineTo(W + 10, 60); ctx.lineTo(x + r * 0.3, y + r * 0.6); ctx.lineTo(x - r * 0.4, y - r * 0.6); ctx.closePath(); ctx.fill();
    /* halo */
    const hr = r * (2.6 + L.bass * 1.2 * I + L.beat * 0.6);
    ctx.globalAlpha = d ? 0.55 : 0.4; ctx.drawImage(GLOW[0], x - hr, y - hr, hr * 2, hr * 2); ctx.globalAlpha = 1;
    /* reflection on the floor */
    if (on('floor') && !on('sunset')) {
      const ry = WB + (WB - y) * 0.42;
      ctx.globalAlpha = d ? 0.28 : 0.22; ctx.drawImage(GLOWW, x - r * 0.9, ry - r * 2.2, r * 1.8, r * 4.4); ctx.globalAlpha = 1;
    }
    /* light specks sweeping the room */
    const amp = (d ? 0.45 : 0.55) + L.treble * 0.35 + L.beat * 0.35;
    for (const s of SPECKS) {
      const a = s.th + ballRot * 1.6, c = Math.cos(a); if (c < 0.05) continue;
      const sx = x + Math.sin(a) * W * 1.05 - (x - W / 2) * 0.6, sy = y + s.ph * 360; if (sx < -30 || sx > W + 30 || sy > H) continue;
      const fl = sy > WB ? 0.42 : 1, rr = (4 + (sy / H) * 9) * s.s * (0.6 + 0.4 * c), al = Math.pow(c, 0.6) * amp;
      ctx.globalAlpha = clamp(al, 0, 1);
      ctx.drawImage(s.k ? GLOW[s.k - 1] : GLOWW, sx - rr * 1.6, sy - rr * 1.6 * fl, rr * 3.2, rr * 3.2 * fl);
    }
    ctx.globalAlpha = 1; ctx.restore();
    /* chain */
    ctx.save(); ctx.strokeStyle = d ? 'rgba(200,200,220,0.6)' : 'rgba(70,70,90,0.7)'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - r + 2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = d ? '#9a9ab0' : '#55556a'; ctx.fillRect(x - 5, y - r - 4, 10, 7);
    drawBallAt(x, y, r, ballRot);
    /* rim tint from the room lights */
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = neon(0, 60, 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r - 1, PI * 0.1, PI * 0.9); ctx.stroke(); ctx.restore();
    for (let k = 0; k < 4; k++) {
      const ga = hash1(k + Math.floor(ballRot * 4), 801) * TAU, gd = hash1(k + Math.floor(ballRot * 4), 802) * r * 0.85;
      const b = clamp(L.beat * 0.9 + L.treble * 0.4 + 0.25 * Math.sin(t * 5 + k * 2), 0, 1);
      if (b > 0.3) glint(x + Math.cos(ga) * gd, y + Math.sin(ga) * gd * 0.9, 6 + b * 14, b);
    }
  }

  /* ---------- fx: laser fans through haze ---------- */
  function fxLasers(t, dt) {
    const I = api.I, d = P.dark;
    laserT += dt * (0.6 + L.mid * 1.2 * I);
    ctx.save();
    if (HAZE) {
      ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
      const drift = mod(t * 12, W);
      ctx.globalAlpha = d ? 0.07 + L.bass * 0.05 * I : 0.12;
      ctx.drawImage(HAZE, -drift, 40, W, H - 40); ctx.drawImage(HAZE, W - drift, 40, W, H - 40);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over'; ctx.lineCap = 'round';
    const srcs = [{ x: 40, y: 46, k: 2, dir: 1 }, { x: W - 40, y: 46, k: 0, dir: -1 }];
    const open = 0.3 + L.bass * 0.35 * I + L.beat * 0.25;
    for (const s of srcs) {
      const base = Math.atan2(H * 0.72 - s.y, W / 2 - s.x) + Math.sin(laserT * 0.9 + s.dir) * 0.35 * s.dir;
      const n = 9, len = 1500, pw = 0.6 + L.beat * 0.4, th = 20 + L.beat * 6;
      ctx.globalAlpha = clamp((d ? 0.75 : 0.7) * pw, 0, 1);
      for (let i = 0; i < n; i++) {
        const a = base + (i / (n - 1) - 0.5) * open * 1.6 + Math.sin(laserT * 2.3 + i) * 0.02, ca = Math.cos(a), sa = Math.sin(a);
        ctx.setTransform(ca, sa, -sa, ca, s.x, s.y); ctx.drawImage(BEAM[s.k], 0, -th / 2, len, th);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 0.8; ctx.drawImage(GLOW[s.k], s.x - 40, s.y - 40, 80, 80); ctx.drawImage(GLOWW, s.x - 14, s.y - 14, 28, 28); ctx.globalAlpha = 1;
    }
    /* a flat laser sheet sweeping the room on strong beats */
    if (L.beat > 0.2) {
      const yy = WB - 40 + Math.sin(laserT * 1.3) * 30;
      const sg = ctx.createLinearGradient(0, yy - 30, 0, yy + 30);
      sg.addColorStop(0, neon(1, 60, 0)); sg.addColorStop(0.5, neon(1, 60, 0.35 * L.beat * I)); sg.addColorStop(1, neon(1, 60, 0));
      ctx.fillStyle = sg; ctx.fillRect(0, yy - 30, W, 60);
    }
    ctx.restore();
  }

  /* ---------- overlay: glitter ---------- */
  function spawnGlitter(n, burst) {
    for (let i = 0; i < n && glit.length < 170; i++) {
      const fromBall = burst && on('ball');
      const x = fromBall ? BALL.x : Math.random() * W, y = fromBall ? BALL.y : -10 - Math.random() * 40;
      const a = Math.random() * TAU, sp = burst ? 60 + Math.random() * 180 : 0;
      glit.push({ x, y, vx: Math.cos(a) * sp + (Math.random() - 0.5) * 20, vy: Math.sin(a) * sp * 0.6 + 20 + Math.random() * 30, rot: Math.random() * TAU, vr: 2 + Math.random() * 6, s: 1.5 + Math.random() * 2.8, gold: Math.random() < 0.55, k: Math.floor(Math.random() * 3), life: 1, d: 4 + Math.random() * 4 });
    }
  }
  function fxGlitter(t, dt) {
    const I = api.I, d = P ? P.dark : api.dark;
    if (!P) ensure();
    if (Math.random() < (0.35 + L.treble * 1.2) * (0.5 + I)) spawnGlitter(1 + Math.floor(L.treble * 3), false);
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    for (let i = glit.length - 1; i >= 0; i--) {
      const p = glit[i];
      p.vx *= 1 - dt * 1.2; p.vy = lerp(p.vy, 38, dt * 1.5);
      p.x += (p.vx + Math.sin(t * 1.3 + p.rot) * 10) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt / p.d;
      if (p.life <= 0 || p.y > H + 10) { glit[i] = glit[glit.length - 1]; glit.pop(); continue; }
      const f = Math.abs(Math.cos(p.rot)), a = clamp(Math.sin(Math.min(1, p.life) * PI) * 1.4, 0, 1) * (0.4 + 0.6 * f);
      const fq = Math.round(f * 4) / 4, aq = Math.round(a * 8) / 8;
      ctx.fillStyle = p.gold ? hs(44, 90, d ? 55 + fq * 40 : 45 + fq * 35, aq) : (p.k ? neon(p.k, d ? 60 + fq * 30 : 55, aq) : hs(220, 15, d ? 70 + fq * 28 : 60 + fq * 30, aq));
      const ca = Math.cos(p.rot * 0.7), sa = Math.sin(p.rot * 0.7), sy = 0.25 + f * 0.75;
      ctx.setTransform(ca, sa, -sa * sy, ca * sy, p.x, p.y); ctx.fillRect(-p.s, -p.s, p.s * 2, p.s * 2);
      if (f > 0.97 && a > 0.5) { ctx.setTransform(1, 0, 0, 1, 0, 0); glint(p.x, p.y, p.s * (3 + L.treble * 4), a * 0.9); }
    }
    ctx.restore();
  }

  /* ---------- overlay: VHS scanlines, tracking and OSD ---------- */
  function fxVhs(t, dt) {
    if (!P) ensure();
    const I = api.I, d = P.dark;
    /* tracking wobble: a thin slice of the frame shifted sideways */
    const band = mod(t * 60, H + 240) - 120, jit = (2 + L.beat * 10 * I) * (Math.sin(t * 40) > 0 ? 1 : -1);
    if (band > 0 && band < H - 24) ctx.drawImage(api.canvas, 0, band, W, 18, jit, band, W, 18);
    ctx.save();
    ctx.globalAlpha = 1; ctx.drawImage(SCAN, 0, 0);
    ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    for (let k = 0; k < 7; k++) {
      const y = band + hash1(k, Math.floor(t * 20)) * 22, w = 30 + hash1(k + 9, Math.floor(t * 20)) * 260, x = hash1(k + 3, Math.floor(t * 20)) * W;
      ctx.fillStyle = 'rgba(255,255,255,' + (d ? 0.18 : 0.35).toFixed(2) + ')'; ctx.fillRect(x, y, w, 1);
    }
    /* soft top glow, like a CRT bloom */
    const tg = ctx.createLinearGradient(0, 0, 0, 120);
    tg.addColorStop(0, neon(1, 60, (d ? 0.12 : 0.08) + L.bass * 0.06 * I)); tg.addColorStop(1, neon(1, 60, 0));
    ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 120);
    ctx.restore();
    /* on-screen display */
    ctx.save(); ctx.font = "20px 'Audiowide', 'Courier New', monospace"; ctx.textBaseline = 'top';
    const secs = Math.floor(t), tc = 'SP  ' + Math.floor(secs / 3600) + ':' + String(Math.floor(secs / 60) % 60).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText('PLAY ▶', 38, 30); ctx.fillText(tc, 38, 56);
    ctx.fillStyle = d ? 'rgba(240,245,255,0.85)' : 'rgba(255,255,255,0.95)'; ctx.fillText('PLAY ▶', 36, 28); ctx.fillText(tc, 36, 54);
    ctx.restore();
  }

  /* ---------- props ---------- */
  function chromeStroke(x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#b8c2d8'); g.addColorStop(0.5, '#4b5168'); g.addColorStop(0.62, '#e9eef8'); g.addColorStop(1, '#8a92aa');
    return g;
  }
  function drawBallShades(t, fx) {
    ensure();
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const r = 0.2, cy = 0.02;
    ctx.strokeStyle = chromeStroke(0, -0.2, 0, 0.2); ctx.lineWidth = 0.025;
    ctx.beginPath(); ctx.moveTo(-0.06, cy - 0.06); ctx.quadraticCurveTo(0, cy - 0.12, 0.06, cy - 0.06); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.43, cy - 0.06); ctx.lineTo(-0.52, cy - 0.04); ctx.moveTo(0.43, cy - 0.06); ctx.lineTo(0.52, cy - 0.04); ctx.stroke();
    for (const cx of [-0.255, 0.255]) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
      ctx.fillStyle = '#0d0d16'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      drawBallAt(cx, cy, r * 1.06, t * 0.8 + (cx > 0 ? 0.3 : 0));
      const sh = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      sh.addColorStop(0, 'rgba(255,255,255,' + (0.18 + fx.beat * 0.3).toFixed(2) + ')'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, col(cx > 0 ? 0.6 : 0.2, 50, 0.3));
      ctx.fillStyle = sh; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.strokeStyle = '#2b2e3c'; ctx.lineWidth = 0.05; ctx.stroke();
      ctx.strokeStyle = chromeStroke(cx - r, cy - r, cx + r, cy + r); ctx.lineWidth = 0.034; ctx.stroke();
      const b = clamp(fx.beat * 0.9 + fx.sparkle * 0.5 + 0.2 * Math.sin(t * 3 + cx * 9), 0, 1);
      if (b > 0.25) glint(cx - r * 0.45, cy - r * 0.45, 0.05 + b * 0.08, b);
    }
    ctx.restore();
  }
  function drawShutter(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const lens = (cx, s) => {
      ctx.beginPath(); ctx.moveTo(cx - 0.21 * s, -0.12); ctx.lineTo(cx + 0.21 * s, -0.12);
      ctx.quadraticCurveTo(cx + 0.235 * s, -0.12, cx + 0.225 * s, -0.06); ctx.lineTo(cx + 0.18 * s, 0.11); ctx.quadraticCurveTo(cx + 0.17 * s, 0.15, cx + 0.12 * s, 0.15);
      ctx.lineTo(cx - 0.15 * s, 0.15); ctx.quadraticCurveTo(cx - 0.2 * s, 0.15, cx - 0.21 * s, 0.1); ctx.lineTo(cx - 0.235 * s, -0.07); ctx.quadraticCurveTo(cx - 0.235 * s, -0.12, cx - 0.21 * s, -0.12); ctx.closePath();
    };
    const pulse = 0.55 + fx.beat * 0.45, c0 = col(0.05, 60, 1), c1 = col(0.55, 60, 1);
    const grad = ctx.createLinearGradient(-0.5, 0, 0.5, 0); grad.addColorStop(0, c0); grad.addColorStop(1, c1);
    /* glow pass */
    ctx.strokeStyle = col(0.3, 62, 0.22 * pulse); ctx.lineWidth = 0.07;
    for (const [cx, s] of [[-0.255, 1], [0.255, -1]]) { lens(cx, s); ctx.stroke(); }
    ctx.lineWidth = 0.03; ctx.strokeStyle = grad;
    ctx.beginPath(); ctx.moveTo(-0.03, -0.1); ctx.quadraticCurveTo(0, -0.13, 0.03, -0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.48, -0.1); ctx.lineTo(-0.53, -0.06); ctx.moveTo(0.48, -0.1); ctx.lineTo(0.53, -0.06); ctx.stroke();
    for (const [cx, s] of [[-0.255, 1], [0.255, -1]]) {
      lens(cx, s); ctx.fillStyle = 'rgba(10,6,20,0.12)'; ctx.fill();
      ctx.save(); lens(cx, s); ctx.clip();
      for (let k = 0; k < 6; k++) {
        const y = -0.1 + k * 0.045, bg = ctx.createLinearGradient(0, y, 0, y + 0.022);
        bg.addColorStop(0, 'rgba(255,255,255,0.9)'); bg.addColorStop(0.4, col(0.05 + k * 0.08, 58 + fx.beat * 12, 1)); bg.addColorStop(1, col(0.1 + k * 0.08, 34, 1));
        ctx.fillStyle = bg; ctx.fillRect(cx - 0.3, y, 0.6, 0.022);
      }
      ctx.restore();
      lens(cx, s); ctx.strokeStyle = 'rgba(20,10,30,0.7)'; ctx.lineWidth = 0.04; ctx.stroke();
      lens(cx, s); ctx.strokeStyle = grad; ctx.lineWidth = 0.026; ctx.stroke();
      lens(cx, s); ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + fx.beat * 0.5).toFixed(2) + ')'; ctx.lineWidth = 0.007; ctx.stroke();
    }
    ctx.restore();
  }
  const TERRY = Array.from({ length: 260 }, (_, i) => [hash1(i, 901) - 0.5, hash1(i, 902)]);
  function drawSweatband(t, fx) {
    ctx.save(); ctx.translate(0, -fx.beat * 0.012); ctx.lineJoin = 'round';
    const k = 0.3, top = (x) => 0.04 + k * x * x, H0 = 0.19;
    const path = () => {
      ctx.beginPath(); ctx.moveTo(-0.5, top(-0.5));
      for (let x = -0.5; x <= 0.501; x += 0.05) ctx.lineTo(x, top(x));
      for (let x = 0.5; x >= -0.501; x -= 0.05) ctx.lineTo(x, top(x) + H0 * (1 - 0.25 * Math.abs(x * 2) ** 3));
      ctx.closePath();
    };
    const base = ctx.createLinearGradient(-0.5, 0, 0.5, 0);
    base.addColorStop(0, '#b9b3c4'); base.addColorStop(0.18, '#fbf8ff'); base.addColorStop(0.5, '#ffffff'); base.addColorStop(0.82, '#f4f0fa'); base.addColorStop(1, '#a9a2b6');
    path(); ctx.fillStyle = base; ctx.fill();
    ctx.save(); path(); ctx.clip();
    /* two stripes in the theme colours */
    for (const [o, c] of [[0.045, 0.0], [0.11, 0.45]]) {
      ctx.beginPath(); for (let x = -0.5; x <= 0.501; x += 0.05) ctx.lineTo(x, top(x) + o); for (let x = 0.5; x >= -0.501; x -= 0.05) ctx.lineTo(x, top(x) + o + 0.03);
      ctx.closePath(); ctx.fillStyle = col(c, 55 + fx.beat * 10, 1); ctx.fill();
    }
    /* terry loops */
    for (const [u, v] of TERRY) { const y = top(u) + v * H0; ctx.fillStyle = v > 0.5 ? 'rgba(60,40,90,0.12)' : 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(u, y, 0.006, 0, TAU); ctx.fill(); }
    const sh = ctx.createLinearGradient(0, 0, 0, 0.3); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(40,20,60,0.3)');
    ctx.fillStyle = sh; ctx.fillRect(-0.5, -0.05, 1, 0.4);
    ctx.restore();
    path(); ctx.strokeStyle = 'rgba(90,70,120,0.55)'; ctx.lineWidth = 0.006; ctx.stroke();
    /* a little logo tag in the middle */
    ctx.fillStyle = col(0.2, 40, 1); ctx.beginPath(); ctx.moveTo(-0.035, 0.09); ctx.lineTo(0.035, 0.09); ctx.lineTo(0.025, 0.155); ctx.lineTo(-0.045, 0.155); ctx.closePath(); ctx.fill();
    if (fx.beat > 0.4 || fx.sparkle > 0.4) glint(0.22, top(0.22) + 0.03, 0.04 + fx.beat * 0.05, clamp(fx.beat + fx.sparkle * 0.5, 0, 1));
    ctx.restore();
  }
  let AFRO = null, afroKey = '';
  function buildAfro() {
    const S = 512, c = mk(S, S), g = c.getContext('2d'), u = (v) => (v + 0.5) * S, d = P ? P.dark : false;
    /* unit box x -0.5..0.5, y -0.62..0.38 */
    const Y = (v) => (v + 0.62) * S;
    const base = g.createRadialGradient(u(-0.12), Y(-0.34), 10, u(0), Y(-0.12), S * 0.55);
    base.addColorStop(0, '#5a3a26'); base.addColorStop(0.6, '#2c1a10'); base.addColorStop(1, '#140b06');
    g.fillStyle = base; g.beginPath(); g.ellipse(u(0), Y(-0.13), S * 0.43, S * 0.43, 0, 0, TAU);
    /* lumpy outline: a ring of curl clumps */
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * TAU + hash1(i, 50) * 0.1, rr = 0.43 + hash1(i, 51) * 0.02, cr = 0.045 + hash1(i, 52) * 0.025;
      const x = Math.cos(a) * rr * 1.03, y = -0.13 + Math.sin(a) * rr;
      if (y + cr > 0.37) continue;
      g.moveTo(u(x) + cr * S, Y(y)); g.arc(u(x), Y(y), cr * S, 0, TAU);
    }
    g.fill();
    for (let i = 0; i < 2600; i++) {
      const a = hash1(i, 41) * TAU, rr = Math.sqrt(hash1(i, 42)), x = Math.cos(a) * rr * 0.47, y = -0.13 + Math.sin(a) * rr * 0.47;
      const lit = clamp(0.55 - x * 0.6 - (y + 0.13) * 0.8, 0, 1), r = 0.008 + hash1(i, 43) * 0.012;
      g.strokeStyle = 'hsla(' + (20 + hash1(i, 44) * 12).toFixed(0) + ',' + (35 + lit * 15).toFixed(0) + '%,' + (6 + lit * 26 * hash1(i, 45)).toFixed(0) + '%,0.8)';
      g.lineWidth = S * 0.004; g.beginPath(); g.arc(u(x), Y(y), r * S, hash1(i, 46) * TAU, hash1(i, 46) * TAU + 4.2); g.stroke();
    }
    /* coloured disco rim light */
    g.globalCompositeOperation = 'source-atop';
    const rim = g.createRadialGradient(u(0.1), Y(-0.06), S * 0.3, u(0), Y(-0.13), S * 0.5);
    rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, P ? neon(0, 60, 0.45) : 'rgba(255,80,200,0.45)');
    g.fillStyle = rim; g.fillRect(0, 0, S, S);
    /* face opening */
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(u(0), Y(0.33), S * 0.245, S * 0.35, 0, 0, TAU); g.fill();
    /* soft fringe so the hairline is not a hard cut */
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 160; i++) {
      const a = -PI * 0.92 + hash1(i, 47) * PI * 0.84, x = Math.cos(a) * 0.245, y = 0.33 + Math.sin(a) * 0.35;
      g.fillStyle = 'hsla(22,35%,' + (8 + hash1(i, 48) * 14).toFixed(0) + '%,0.9)'; g.beginPath(); g.arc(u(x), Y(y), S * (0.006 + hash1(i, 49) * 0.01), 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    void d;
    AFRO = c;
  }
  function drawAfro(t, fx) {
    if (!P) readPalette();
    const key = P.a.h + '|' + P.dark; if (!AFRO || key !== afroKey) { buildAfro(); afroKey = key; }
    const sq = 1 + fx.beat * 0.035, sway = Math.sin(t * 2.2) * 0.01;
    ctx.save(); ctx.translate(0, 0.25); ctx.scale(sq, 2 - sq); ctx.rotate(sway); ctx.translate(0, -0.25);
    ctx.drawImage(AFRO, -0.5, -0.62, 1, 1);
    ctx.restore();
    if (fx.beat > 0.5) glint(-0.24, -0.46, 0.04 + fx.beat * 0.04, fx.beat * 0.8);
  }
  function drawBallHat(t, fx) {
    ensure();
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* velvet band over the crown */
    ctx.beginPath(); ctx.moveTo(-0.44, 0.16); ctx.quadraticCurveTo(0, -0.18, 0.44, 0.16);
    ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 0.07; ctx.stroke();
    ctx.strokeStyle = col(0.1, 40, 1); ctx.lineWidth = 0.05; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(-0.4, 0.12); ctx.quadraticCurveTo(0, -0.2, 0.4, 0.12); ctx.stroke();
    /* springy boppers */
    for (const s of [-1, 1]) {
      const wob = Math.sin(t * 6 + s) * 0.03 + s * fx.beat * 0.04, bx = s * 0.28 + wob, by = -0.42 - fx.beat * 0.03;
      ctx.strokeStyle = '#c9cede'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(s * 0.2, -0.02);
      for (let k = 1; k <= 12; k++) { const u = k / 12; ctx.lineTo(lerp(s * 0.2, bx, u) + Math.sin(u * 24) * 0.015, lerp(-0.02, by + 0.08, u)); }
      ctx.stroke();
      drawBallAt(bx, by, 0.085, t * 1.5 + s);
    }
    /* centre ball on a stem */
    ctx.fillStyle = chromeStroke(-0.03, 0, 0.03, 0); ctx.fillRect(-0.015, -0.3, 0.03, 0.18);
    const cy = -0.42 - fx.beat * 0.02;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const hr = 0.32 + fx.beat * 0.15; const gr = ctx.createRadialGradient(0, cy, 0.05, 0, cy, hr);
    gr.addColorStop(0, col(0.3, 70, 0.35 + fx.beat * 0.3)); gr.addColorStop(1, col(0.3, 70, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, cy, hr, 0, TAU); ctx.fill();
    /* light rays on the beat */
    if (fx.beat > 0.15) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (fx.beat * 0.6).toFixed(2) + ')'; ctx.lineWidth = 0.006;
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.17, cy + Math.sin(a) * 0.17); ctx.lineTo(Math.cos(a) * (0.26 + fx.beat * 0.12), cy + Math.sin(a) * (0.26 + fx.beat * 0.12)); ctx.stroke(); }
    }
    ctx.restore();
    drawBallAt(0, cy, 0.15, t * 1.1);
    const b = clamp(fx.beat + fx.sparkle * 0.5 + 0.2 * Math.sin(t * 4), 0, 1);
    if (b > 0.3) glint(-0.05, cy - 0.06, 0.04 + b * 0.06, b);
    ctx.restore();
  }

  /* ---------- assemble ---------- */
  const presets = [
    { id: 'studio54', name: 'Studio 54', dark: true, hue: 300, tint: 34, accent: { h: 45, s: 85, l: 60 }, stops: [[312, 78], [272, 62], [45, 88]], effects: ['floor', 'ball', 'glitter'] },
    { id: 'synthwave', name: 'Synthwave Sunset', dark: true, hue: 270, tint: 40, accent: { h: 320, s: 85, l: 64 }, stops: [[322, 85], [268, 68], [188, 85]], effects: ['sunset', 'glitter', 'vhs'] },
    { id: 'rink', name: 'Roller Rink', dark: false, hue: 190, tint: 34, accent: { h: 330, s: 70, l: 46 }, stops: [[332, 72], [186, 66], [48, 85]], effects: ['floor', 'ball', 'glitter'] },
    { id: 'laser', name: 'Laser Club', dark: true, hue: 250, tint: 38, accent: { h: 172, s: 80, l: 56 }, stops: [[174, 88], [292, 78], [128, 75]], effects: ['floor', 'lasers', 'ball', 'vhs'] },
    { id: 'miami', name: 'Miami Pastel', dark: false, hue: 330, tint: 40, accent: { h: 176, s: 60, l: 36 }, stops: [[338, 66], [176, 56], [30, 80]], effects: ['sunset', 'glitter'] },
    { id: 'fever', name: 'Gold Fever', dark: true, hue: 32, tint: 38, accent: { h: 44, s: 90, l: 58 }, stops: [[42, 88], [18, 80], [330, 66]], effects: ['floor', 'ball', 'lasers', 'glitter'] }
  ];
  const acc = {
    'disco80s-ballshades': { name: 'Mirror-ball sunglasses', anchor: 'eyes', wMul: 1.2, mx: 0.5, my: 0.4, msize: 0.235, draw: drawBallShades },
    'disco80s-shutter': { name: 'Neon shutter shades', anchor: 'eyes', wMul: 1.15, mx: 0.5, my: 0.4, msize: 0.226, draw: drawShutter },
    'disco80s-sweatband': { name: '80s terry sweatband', anchor: 'top', wMul: 1.1, mx: 0.5, my: 0.28, msize: 0.234, draw: drawSweatband },
    'disco80s-afro': { name: 'Big disco afro', anchor: 'top', wMul: 2.05, mx: 0.5, my: 0.28, msize: 0.436, draw: drawAfro },
    'disco80s-ballhat': { name: 'Disco-ball boppers', anchor: 'crown', wMul: 1.3, mx: 0.5, my: 0.26, msize: 0.27, draw: drawBallHat }
  };

  return {
    id: 'disco80s', name: '80s & Disco', emoji: '🪩',
    tagline: '80s and disco night: mirror balls, light-up floors, synthwave sunsets and lasers.',
    fonts: { display: "'Audiowide', 'Trebuchet MS', sans-serif", href: 'https://fonts.googleapis.com/css2?family=Audiowide&display=swap' },
    fx: [
      { id: 'sunset', name: 'Synthwave sunset', on: false, fn: fxSunset },
      { id: 'floor', name: 'Dance floor', on: true, fn: fxFloor },
      { id: 'lasers', name: 'Lasers', on: false, fn: fxLasers },
      { id: 'ball', name: 'Mirror ball', on: true, fn: fxBall },
      { id: 'glitter', name: 'Glitter', on: true, fn: fxGlitter, overlay: true },
      { id: 'vhs', name: 'VHS glow', on: false, fn: fxVhs, overlay: true }
    ],
    order: ['sunset', 'floor', 'lasers', 'ball', 'glitter', 'vhs'],
    backdrop,
    onTheme: () => { dirty = true; },
    onBeat: () => {
      beatN++; if (beatN % 8 === 0) pat++;
      flash = 1;
      if (api.fxOn('glitter')) spawnGlitter(10 + Math.floor(L.bass * 14), true);
    },
    presets,
    defaultTheme: 'studio54',
    pickPreset: (r) => {
      const e = r.energy || 0.08, bpm = r.bpm || 110, br = r.bright || 0.07;
      if (e > 0.12) return bpm > 120 ? 'laser' : 'fever';
      if (bpm < 100) return br > 0.08 ? 'miami' : 'synthwave';
      if (br > 0.09) return 'rink';
      return 'studio54';
    },
    palettes: {
      neon: ['Neon Night', [[318, 85], [272, 70], [186, 85]]],
      gold: ['Gold Glitter', [[45, 88], [30, 72], [350, 60]]],
      miami: ['Miami Pastel', [[338, 66], [176, 56], [45, 72]]],
      chrome: ['Chrome', [[220, 20], [262, 32], [190, 28]]],
      arcade: ['Arcade', [[120, 80], [300, 80], [200, 85]]]
    },
    acc,
    fallback: ['disco80s-ballshades', 'disco80s-afro', 'disco80s-shutter', 'disco80s-ballhat', 'disco80s-sweatband'],
    match: [
      [/physical|work ?out|sweat|jump|maniac|flashdance|fame|eye of the tiger|let'?s get|aerobic|run/i, 'disco80s-sweatband'],
      [/afro|funk|boogie|soul|groove|fever|stayin|alive|survive|celebrat|freak|y\.?m\.?c\.?a|brick house|get down/i, 'disco80s-afro'],
      [/neon|girls|fun|video|radio|synth|electric|future|prayer|africa|take on me|tainted|sweet dreams|blue monday/i, 'disco80s-shutter'],
      [/disco|mirror|glitter|sparkl|shine|star|dancing queen|diamond|gold/i, 'disco80s-ballshades'],
      [/danc|night|party|floor|tonight|saturday|boogie wonderland|club|lights/i, 'disco80s-ballhat']
    ],
    extras: { light: ['pastel leg-warmer headband', 'pink heart sunglasses', 'white feather boa'], dark: ['neon glow-stick crown', 'gold sequin top hat', 'chrome star sunglasses'] },
    lib: [
      ["I_izvAbhExY","Stayin' Alive","Bee Gees","Bee_Gees_-_Stayin_Alive_Official_Video","hit"],
      ["6dYWe1c3OyU","I Will Survive","Gloria Gaynor","Gloria_Gaynor_-_I_Will_Survive","hit"],
      ["xFrGuyw1V8s","Dancing Queen","ABBA","ABBA_-_Dancing_Queen_Official_Music_Video","hit"],
      ["CS9OO0S5w2k","Y.M.C.A.","Village People","Village_People_-_YMCA_OFFICIAL_Music_Video_1978","hit"],
      ["Gs069dndIYk","September","Earth, Wind & Fire","Earth_Wind_Fire_-_September_Official_HD_Video","hit"],
      ["PIb6AZdTr-A","Girls Just Want To Have Fun","Cyndi Lauper","Cyndi_Lauper_-_Girls_Just_Want_To_Have_Fun_Official_Video","hit"],
      ["djV11Xbc914","Take On Me","a-ha","a-ha_-_Take_On_Me_Official_Video_4K","hit"],
      ["eH3giaIzONA","I Wanna Dance With Somebody","Whitney Houston","Whitney_Houston_-_I_Wanna_Dance_With_Somebody_Who_Loves_Me_Official_4K_Video","hit"],
      ["Zi_XLOBDo_Y","Billie Jean","Michael Jackson","Michael_Jackson_-_Billie_Jean_Official_Video","hit"],
      ["3GwjfUFyY6M","Celebration","Kool & The Gang","Kool_The_Gang_-_Celebration","hit"],
      ["pIgZ7gMze7A","Wake Me Up Before You Go-Go","Wham!","Wham_-_Wake_Me_Up_Before_You_Go-Go_Official_Video","hit"],
      ["FTQbiNvZqaY","Africa","Toto","Toto_-_Africa_Official_HD_Video","hit"],
      ["lDK9QqIzhwk","Livin' On A Prayer","Bon Jovi","Bon_Jovi_-_Livin_On_A_Prayer","hit"],
      ["aXgSHL7efKg","Le Freak","Chic","CHIC_-_Le_Freak_Official_Music_Video","hit"]
    ],
    media: 'media/disco80s/'
  };
});
