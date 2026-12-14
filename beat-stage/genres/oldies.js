/* Beat Stage genre: Oldies (1950s-60s). Diner, drive-in, sock-hop floor, jukebox, neon and floating notes. */
(window.BEAT_GENRES = window.BEAT_GENRES || []).push(function (api) {
  const { ctx, W, H, HOR, TAU, L, hs, fbm, vnoise, hash1, clamp, glint } = api;
  const hueLerp = api.hueLerp || ((a, b, f) => a + (b - a) * f);
  const FONT = "'Pacifico', cursive";
  const I = () => (api.I == null ? 1 : api.I);
  const on = (id) => (api.fxOn ? api.fxOn(id) : true);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; };
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const chrome = (g, x0, y0, x1, y1, d) => {
    const c = g.createLinearGradient(x0, y0, x1, y1);
    c.addColorStop(0, d ? '#8b93a8' : '#ffffff'); c.addColorStop(0.35, d ? '#3a4152' : '#aeb6c4'); c.addColorStop(0.5, d ? '#d9deea' : '#f4f6fa');
    c.addColorStop(0.62, d ? '#4a5266' : '#8f98a8'); c.addColorStop(1, d ? '#20242f' : '#d7dce6');
    return c;
  };

  /* ---------- theme ---------- */
  let TH = null, lastStops = null, lastDark = null, dirty = true;
  function readTheme() {
    const st = api.stops && api.stops.length ? api.stops : [[340, 70], [170, 55], [45, 75]];
    const n = st.length, S = (i) => st[i % n];
    return { d: !!api.dark, h1: S(0)[0], s1: clamp(S(0)[1], 35, 90), h2: S(1)[0], s2: clamp(S(1)[1], 30, 90), h3: S(2)[0], s3: clamp(S(2)[1], 30, 90) };
  }
  function th() { if (!TH) TH = readTheme(); return TH; }

  /* ---------- geometry ---------- */
  const FLOOR_F = H - HOR;                       // perspective focal: y = HOR + F / z
  const WALLB = HOR + 20;                         // indoor wall meets floor here
  const Z_IN = FLOOR_F / (WALLB - HOR), Z_OUT = 8; // outdoor dance floor ends at z = 8
  const OUT_EDGE = HOR + FLOOR_F / Z_OUT;
  const DINER = { x: 18, y: HOR + 12 - 310, w: 480, h: 320 };
  const SCR = { x: 852, y: 78, w: 336, h: 170 };
  const DI = { x: 720, y: 30, w: 560, h: HOR + 40 - 30 };
  const CAR = { x: 792, base: OUT_EDGE - 4, w: 380, h: 112 };
  const JB = { x: 58, base: 486, w: 190, h: 312, cx: 95, R: 82, top: 30, k: 1.28 };
  const jx = () => (on('diner') && !on('drivein') ? W - 40 - JB.w * JB.k : 40);
  const SIGN = { x: 470, y: 50, w: 340, h: 104 };

  let BG_OUT, BG_IN, FLOOR_IN, FLOOR_OUT, DINER_IMG, DINER_LIT, DINER_GLOW, DRIVE_IMG, FILM_IMG, CAR_BODY, CAR_WHEEL, JUKE_IMG, SIGN_PANEL, SIGN_LIT, SIGN_UNLIT, SWOOSH_LIT, RECORD_IMG, NOTE_IMG = [], BULB_IMG = [];

  /* ---------- stars ---------- */
  const TW = Array.from({ length: 46 }, (_, i) => ({ x: hash1(i, 501) * W, y: Math.pow(hash1(i, 502), 1.5) * HOR * 0.8, r: 0.6 + hash1(i, 503) * 1.2, p: hash1(i, 504) * TAU }));

  /* ---------- outdoor backdrop: dusk sky, distant town, parking lot ---------- */
  function buildOut() {
    const T = th(), d = T.d, [c, g] = mk(W, H);
    const sk = g.createLinearGradient(0, 0, 0, HOR);
    if (d) {
      sk.addColorStop(0, hs(234, 55, 6)); sk.addColorStop(0.45, hs(hueLerp(255, T.h2, 0.25), 45, 12));
      sk.addColorStop(0.82, hs(hueLerp(300, T.h1, 0.5), 48, 22)); sk.addColorStop(1, hs(hueLerp(18, T.h1, 0.35), 62, 33));
    } else {
      sk.addColorStop(0, hs(hueLerp(196, T.h2, 0.25), 58, 70)); sk.addColorStop(0.42, hs(hueLerp(332, T.h1, 0.35), 58, 84));
      sk.addColorStop(0.8, hs(26, 88, 85)); sk.addColorStop(1, hs(42, 92, 90));
    }
    g.fillStyle = sk; g.fillRect(0, 0, W, HOR + 2);
    const glow = g.createRadialGradient(W * 0.5, HOR, 10, W * 0.5, HOR, W * 0.6);
    glow.addColorStop(0, d ? hs(hueLerp(330, T.h1, 0.5), 80, 50, 0.45) : hs(30, 100, 86, 0.75)); glow.addColorStop(1, d ? hs(300, 60, 30, 0) : hs(30, 100, 86, 0));
    g.fillStyle = glow; g.fillRect(0, 0, W, HOR + 2);
    if (d) {
      g.fillStyle = '#fff';
      for (let i = 0; i < 150; i++) {
        const y = Math.pow(hash1(i, 61), 1.4) * HOR * 0.85;
        g.globalAlpha = (0.25 + hash1(i, 62) * 0.6) * (1 - y / HOR); g.beginPath(); g.arc(hash1(i, 60) * W, y, 0.4 + hash1(i, 63) * 0.9, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
    /* painted streak clouds lit from the low sun */
    for (let i = 0; i < 16; i++) {
      const x = hash1(i, 71) * W, y = 30 + Math.pow(hash1(i, 72), 0.8) * HOR * 0.62, w = 110 + hash1(i, 73) * 260, hh = 8 + hash1(i, 74) * 16;
      const lit = d ? hs(hueLerp(300, T.h1, 0.5), 45, 28 + (y / HOR) * 14, 0.55) : hs(hueLerp(345, T.h1, 0.3), 75, 88 - (y / HOR) * 4, 0.75);
      for (let k = 0; k < 5; k++) {
        const ox = (hash1(i * 7 + k, 75) - 0.5) * w * 0.8, oy = (hash1(i * 7 + k, 76) - 0.5) * hh * 0.8, rr = w * (0.25 + hash1(i * 7 + k, 77) * 0.3);
        g.save(); g.translate(x + ox, y + oy); g.scale(1, hh / rr);
        const cg = g.createRadialGradient(0, rr * 0.25, 0, 0, 0, rr);
        cg.addColorStop(0, lit); cg.addColorStop(1, d ? hs(280, 40, 20, 0) : hs(340, 80, 92, 0));
        g.fillStyle = cg; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fill(); g.restore();
      }
    }
    /* distant hills */
    const hz = d ? [hs(260, 30, 16), hs(255, 30, 11)] : [hs(hueLerp(250, T.h2, 0.3), 25, 72), hs(hueLerp(210, T.h2, 0.3), 25, 62)];
    for (let k = 0; k < 2; k++) {
      g.fillStyle = hz[k]; g.beginPath(); g.moveTo(0, HOR + 2);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, HOR - 6 - fbm(x / (260 - k * 90), 13 + k * 9, 4) * (34 - k * 16));
      g.lineTo(W, HOR + 2); g.closePath(); g.fill();
    }
    /* small town + water tower in the far middle */
    const town = d ? hs(250, 30, 8) : hs(hueLerp(220, T.h2, 0.2), 22, 52);
    g.fillStyle = town;
    for (let i = 0; i < 26; i++) {
      const x = 430 + i * 16 + hash1(i, 81) * 8, bw = 10 + hash1(i, 82) * 16, bh = 6 + Math.pow(hash1(i, 83), 2) * 34;
      g.fillRect(x, HOR - bh, bw, bh + 2);
      if (d) {
        g.fillStyle = hs(45, 90, 70, 0.75);
        for (let wy = HOR - bh + 4; wy < HOR - 3; wy += 6) for (let wx = x + 2; wx < x + bw - 2; wx += 4) if (hash1(wx * 3 + wy, 84) > 0.62) g.fillRect(wx, wy, 1.6, 2);
        g.fillStyle = town;
      }
    }
    const tx = 560, ty = HOR - 62;
    g.fillRect(tx - 12, ty + 16, 2, 46); g.fillRect(tx + 10, ty + 16, 2, 46); g.fillRect(tx - 1, ty + 16, 2, 46);
    g.beginPath(); g.ellipse(tx, ty + 12, 18, 9, 0, 0, TAU); g.fill(); g.fillRect(tx - 18, ty, 36, 12);
    g.beginPath(); g.moveTo(tx - 19, ty + 1); g.lineTo(tx, ty - 10); g.lineTo(tx + 19, ty + 1); g.fill();
    /* tree line */
    g.fillStyle = d ? hs(250, 25, 7) : hs(hueLerp(170, T.h2, 0.3), 25, 40);
    g.beginPath(); g.moveTo(0, HOR + 2);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, HOR - 2 - Math.pow(vnoise(x / 26, 91), 2.2) * 16 * (x < 420 || x > 820 ? 1 : 0.35));
    g.lineTo(W, HOR + 2); g.closePath(); g.fill();
    /* telephone poles and sagging wires */
    g.strokeStyle = d ? 'rgba(10,8,22,0.9)' : 'rgba(70,60,80,0.55)'; g.lineWidth = 1.2;
    const poles = [60, 300, 520, 700, 880, 1060, 1240];
    for (const px of poles) { g.beginPath(); g.moveTo(px, HOR + 2); g.lineTo(px, HOR - 52); g.moveTo(px - 8, HOR - 47); g.lineTo(px + 8, HOR - 47); g.stroke(); }
    g.lineWidth = 0.7;
    for (let k = 0; k < poles.length - 1; k++) for (const o of [-7, 7]) {
      g.beginPath(); g.moveTo(poles[k] + o, HOR - 47); g.quadraticCurveTo((poles[k] + poles[k + 1]) / 2, HOR - 34, poles[k + 1] + o, HOR - 47); g.stroke();
    }
    /* parking lot */
    const gr = g.createLinearGradient(0, HOR, 0, H);
    if (d) { gr.addColorStop(0, hs(hueLerp(290, T.h1, 0.3), 25, 16)); gr.addColorStop(0.3, hs(240, 18, 9)); gr.addColorStop(1, hs(240, 20, 5)); }
    else { gr.addColorStop(0, hs(28, 40, 78)); gr.addColorStop(0.3, hs(hueLerp(250, T.h2, 0.2), 10, 60)); gr.addColorStop(1, hs(240, 10, 42)); }
    g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);
    for (let i = 0; i < 4200; i++) {
      const y = HOR + Math.pow(Math.random(), 0.8) * (H - HOR), f = (y - HOR) / (H - HOR), v = Math.random() < 0.5 ? 255 : 0;
      g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.04 + f * 0.08).toFixed(3) + ')'; g.fillRect(Math.random() * W, y, 0.6 + f * 1.6, 0.6 + f * 1.2);
    }
    g.strokeStyle = d ? 'rgba(255,240,220,0.06)' : 'rgba(255,255,255,0.2)'; g.lineWidth = 2;
    for (let k = -7; k <= 7; k++) { g.beginPath(); g.moveTo(W / 2 + k * 34, HOR + 6); g.lineTo(W / 2 + k * 300, H); g.stroke(); }
    const haze = g.createLinearGradient(0, HOR - 20, 0, HOR + 40);
    const hzC = d ? [hueLerp(300, T.h1, 0.4), 40, 26] : [30, 70, 86];
    haze.addColorStop(0, hs(hzC[0], hzC[1], hzC[2], 0)); haze.addColorStop(0.4, hs(hzC[0], hzC[1], hzC[2], 0.5)); haze.addColorStop(1, hs(hzC[0], hzC[1], hzC[2], 0));
    g.fillStyle = haze; g.fillRect(0, HOR - 20, W, 60);
    return c;
  }

  /* ---------- indoor backdrop: malt-shop wall with chrome rail ---------- */
  function buildIn() {
    const T = th(), d = T.d, [c, g] = mk(W, H);
    const wh = T.h2, ws = T.s2;
    const wall = g.createLinearGradient(0, 0, 0, WALLB);
    if (d) { wall.addColorStop(0, hs(wh, ws * 0.45, 9)); wall.addColorStop(0.6, hs(wh, ws * 0.5, 17)); wall.addColorStop(1, hs(wh, ws * 0.45, 12)); }
    else { wall.addColorStop(0, hs(wh, ws * 0.55, 80)); wall.addColorStop(0.6, hs(wh, ws * 0.6, 86)); wall.addColorStop(1, hs(wh, ws * 0.5, 78)); }
    g.fillStyle = wall; g.fillRect(0, 0, W, WALLB);
    /* atomic wallpaper: starbursts and boomerangs */
    g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = hash1(i, 111) * W, y = 20 + hash1(i, 112) * (HOR - 150), k = hash1(i, 113);
      g.strokeStyle = d ? hs(T.h3, 60, 60, 0.12) : hs(i % 2 ? T.h1 : T.h3, 50, 50, 0.13); g.lineWidth = 1.4;
      if (k < 0.5) {
        const r = 6 + hash1(i, 114) * 9; g.beginPath();
        for (let a = 0; a < 8; a++) { const an = a / 8 * TAU; g.moveTo(x + Math.cos(an) * r * 0.3, y + Math.sin(an) * r * 0.3); g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); }
        g.stroke();
      } else {
        g.save(); g.translate(x, y); g.rotate(hash1(i, 115) * TAU); g.fillStyle = g.strokeStyle;
        g.beginPath(); g.moveTo(-14, 4); g.quadraticCurveTo(0, -12, 14, 4); g.quadraticCurveTo(0, -3, -14, 4); g.fill(); g.restore();
      }
    }
    /* warm sconce pools */
    for (const sx of [180, 640, 1100]) {
      const p = g.createRadialGradient(sx, 10, 4, sx, 60, 300);
      p.addColorStop(0, d ? hs(40, 90, 70, 0.36) : hs(45, 100, 96, 0.6)); p.addColorStop(1, hs(40, 90, 70, 0));
      g.fillStyle = p; g.fillRect(sx - 320, 0, 640, HOR);
    }
    /* framed records hang at these spots (records spin in the frame loop) */
    for (const rx of [410, 870]) {
      const ry = 222, s = 66;
      g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
      g.fillStyle = d ? hs(T.h1, 30, 12) : '#fbf6ea'; g.fillRect(rx - s, ry - s, s * 2, s * 2); g.restore();
      g.lineWidth = 6; g.strokeStyle = chrome(g, rx - s, ry - s, rx + s, ry + s, d); g.strokeRect(rx - s, ry - s, s * 2, s * 2);
      const mat = g.createLinearGradient(rx - s, ry - s, rx + s, ry + s);
      mat.addColorStop(0, d ? hs(T.h1, 40, 18) : hs(T.h1, 40, 88)); mat.addColorStop(1, d ? hs(T.h1, 40, 10) : hs(T.h1, 35, 78));
      g.fillStyle = mat; g.fillRect(rx - s + 5, ry - s + 5, s * 2 - 10, s * 2 - 10);
    }
    /* chrome rail, enamel stripe, wainscot */
    const ry = HOR - 96;
    g.fillStyle = chrome(g, 0, ry, 0, ry + 14, d); g.fillRect(0, ry, W, 14);
    g.fillStyle = hs(T.h1, T.s1, d ? 34 : 52); g.fillRect(0, ry + 14, W, 12);
    g.fillStyle = chrome(g, 0, ry + 26, 0, ry + 32, d); g.fillRect(0, ry + 26, W, 6);
    const wn = g.createLinearGradient(0, ry + 32, 0, WALLB);
    wn.addColorStop(0, d ? hs(T.h3, T.s3 * 0.5, 16) : hs(T.h3, T.s3 * 0.6, 80)); wn.addColorStop(1, d ? hs(T.h3, T.s3 * 0.5, 8) : hs(T.h3, T.s3 * 0.6, 66));
    g.fillStyle = wn; g.fillRect(0, ry + 32, W, WALLB - ry - 32);
    for (let x = 0; x < W; x += 22) {
      g.fillStyle = d ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.09)'; g.fillRect(x, ry + 32, 2, WALLB - ry - 32);
      g.fillStyle = d ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.4)'; g.fillRect(x + 2, ry + 32, 1, WALLB - ry - 32);
    }
    g.fillStyle = chrome(g, 0, WALLB - 8, 0, WALLB, d); g.fillRect(0, WALLB - 8, W, 8);
    /* plain linoleum floor (the checker fx paints over it) */
    const fl = g.createLinearGradient(0, WALLB, 0, H);
    fl.addColorStop(0, d ? hs(T.h3, 20, 14) : hs(T.h3, 25, 80)); fl.addColorStop(1, d ? hs(T.h3, 25, 6) : hs(T.h3, 25, 62));
    g.fillStyle = fl; g.fillRect(0, WALLB, W, H - WALLB);
    const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, W * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, d ? 'rgba(0,0,0,0.45)' : 'rgba(80,40,40,0.16)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }

  /* ---------- checkerboard floor in perspective ---------- */
  function buildFloor(zFar, outdoor) {
    const T = th(), d = T.d, fh = H - HOR, [c, g] = mk(W, fh), F = FLOOR_F, VX = W / 2, s = 0.42, zNear = 0.98;
    const A = d ? hs(T.h1, T.s1 * 0.7, 24) : hs(T.h1, T.s1 * 0.7, 60), B = d ? hs(235, 18, 8) : hs(42, 50, 93);
    const yEdge = F / zFar;
    g.fillStyle = B; g.fillRect(0, yEdge, W, fh - yEdge);
    g.fillStyle = A;
    for (let i = 0; ; i++) {
      const z0 = zNear + i * s; if (z0 >= zFar) break;
      const z1 = Math.min(zFar, z0 + s), y0 = F / z0, y1 = F / z1, xr = (VX + 40) * z0 / F;
      const j0 = Math.floor(-xr / s) - 1, j1 = Math.ceil(xr / s) + 1;
      g.beginPath();
      for (let j = j0; j <= j1; j++) {
        if (((i + j) & 1) === 0) continue;
        const X0 = j * s, X1 = X0 + s;
        g.moveTo(VX + X0 * F / z0, y0); g.lineTo(VX + X1 * F / z0, y0); g.lineTo(VX + X1 * F / z1, y1); g.lineTo(VX + X0 * F / z1, y1); g.closePath();
      }
      g.fill();
    }
    /* polish: soft sheen, scuffs and depth haze */
    const sh = g.createLinearGradient(0, yEdge, 0, fh);
    sh.addColorStop(0, d ? 'rgba(120,110,170,0.35)' : 'rgba(255,250,240,0.55)'); sh.addColorStop(0.35, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, d ? 'rgba(0,0,0,0.35)' : 'rgba(60,30,30,0.12)');
    g.fillStyle = sh; g.fillRect(0, yEdge, W, fh - yEdge);
    for (let i = 0; i < 900; i++) {
      const y = yEdge + Math.random() * (fh - yEdge), x = Math.random() * W, l = 3 + Math.random() * 14 * (y / fh);
      g.strokeStyle = 'rgba(' + (d ? '255,255,255,' : '90,60,50,') + (0.02 + Math.random() * 0.04).toFixed(3) + ')'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (Math.random() - 0.5) * 2); g.stroke();
    }
    const side = g.createLinearGradient(0, 0, W, 0);
    side.addColorStop(0, d ? 'rgba(0,0,0,0.5)' : 'rgba(60,30,40,0.18)'); side.addColorStop(0.3, 'rgba(0,0,0,0)'); side.addColorStop(0.7, 'rgba(0,0,0,0)'); side.addColorStop(1, d ? 'rgba(0,0,0,0.5)' : 'rgba(60,30,40,0.18)');
    g.fillStyle = side; g.fillRect(0, yEdge, W, fh - yEdge);
    const wash = g.createLinearGradient(0, fh * 0.35, 0, fh);
    wash.addColorStop(0, 'rgba(0,0,0,0)'); wash.addColorStop(1, d ? 'rgba(5,3,12,0.5)' : 'rgba(255,244,240,0.42)');
    g.fillStyle = wash; g.fillRect(0, fh * 0.35, W, fh * 0.65);
    if (outdoor) {
      g.fillStyle = chrome(g, 0, yEdge - 3, 0, yEdge + 4, d); g.fillRect(0, yEdge - 3, W, 7);
    } else {
      const hz = g.createLinearGradient(0, yEdge, 0, yEdge + 60);
      hz.addColorStop(0, d ? 'rgba(10,8,20,0.65)' : 'rgba(250,240,235,0.6)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hz; g.fillRect(0, yEdge, W, 60);
    }
    return c;
  }

  /* ---------- neon sprites ---------- */
  function neonText(text, px, hue, w, h, lit) {
    const [c, g] = mk(w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = px + 'px ' + FONT;
    const mw = g.measureText(text).width; if (mw > w - 50) g.font = (px * (w - 50) / mw).toFixed(1) + 'px ' + FONT;
    const x = w / 2, y = h / 2 + px * 0.06;
    if (lit) {
      g.shadowColor = hs(hue, 100, 55); g.shadowBlur = 24; g.strokeStyle = hs(hue, 100, 60); g.lineWidth = 5; g.strokeText(text, x, y);
      g.shadowBlur = 10; g.strokeText(text, x, y);
      g.shadowBlur = 4; g.shadowColor = hs(hue, 100, 80); g.strokeStyle = hs(hue, 100, 93); g.lineWidth = 1.8; g.strokeText(text, x, y);
    } else {
      g.strokeStyle = hs(hue, 30, 42, 0.85); g.lineWidth = 4.5; g.strokeText(text, x, y);
      g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 1; g.strokeText(text, x, y);
    }
    return c;
  }
  function buildSign() {
    const T = th(), d = T.d, pad = 30, w = SIGN.w + pad * 2, h = SIGN.h + pad * 2;
    let [c, g] = mk(w, h);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    rrect(g, pad, pad, SIGN.w, SIGN.h, 22); g.fillStyle = d ? hs(T.h2, 35, 8) : hs(T.h2, 30, 16); g.fill(); g.restore();
    rrect(g, pad, pad, SIGN.w, SIGN.h, 22); g.lineWidth = 6; g.strokeStyle = chrome(g, 0, pad, 0, pad + SIGN.h, d); g.stroke();
    const sh = g.createLinearGradient(0, pad, 0, pad + SIGN.h); sh.addColorStop(0, 'rgba(255,255,255,0.1)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    rrect(g, pad + 4, pad + 4, SIGN.w - 8, SIGN.h - 8, 18); g.fillStyle = sh; g.fill();
    SIGN_PANEL = c;
    SIGN_LIT = neonText("Rock 'n' Roll", 50, T.h1, w, h - 14, true);
    SIGN_UNLIT = neonText("Rock 'n' Roll", 50, T.h1, w, h - 14, false);
    [c, g] = mk(w, h);
    const sw = (lit) => {
      g.lineCap = 'round'; g.beginPath(); g.moveTo(pad + 60, h - pad - 18); g.bezierCurveTo(pad + 140, h - pad - 4, pad + 230, h - pad - 30, pad + SIGN.w - 50, h - pad - 16);
      g.stroke();
      for (const [sx, sy, r] of [[pad + 28, pad + 26, 9], [pad + SIGN.w - 26, pad + 30, 7]]) {
        g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.stroke();
      }
    };
    g.shadowColor = hs(T.h3, 100, 55); g.shadowBlur = 16; g.strokeStyle = hs(T.h3, 100, 62); g.lineWidth = 4; sw(); g.shadowBlur = 0; g.strokeStyle = hs(T.h3, 100, 92); g.lineWidth = 1.4; sw();
    SWOOSH_LIT = c;
  }

  /* ---------- diner ---------- */
  function buildDiner() {
    const T = th(), d = T.d, [c, g] = mk(DINER.w, DINER.h), base = 304, top = 120;
    const body = () => { g.beginPath(); g.moveTo(12, top); g.lineTo(380, top); g.ellipse(380, (top + base) / 2, 64, (base - top) / 2, 0, -Math.PI / 2, Math.PI / 2); g.lineTo(12, base); g.closePath(); };
    /* ground shadow */
    const shd = g.createRadialGradient(220, base + 4, 10, 220, base + 4, 260); shd.addColorStop(0, 'rgba(0,0,0,0.45)'); shd.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, 0.08); g.fillStyle = shd; g.beginPath(); g.arc(220, (base + 4) / 0.08, 260, 0, TAU); g.fill(); g.restore();
    /* roof sign: board on posts */
    g.fillStyle = d ? '#2a2c38' : '#6b6f7c'; g.fillRect(150, 86, 6, 36); g.fillRect(300, 86, 6, 36);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    rrect(g, 110, 22, 236, 68, 14); g.fillStyle = d ? hs(T.h2, 35, 10) : hs(T.h2, 35, 22); g.fill(); g.restore();
    rrect(g, 110, 22, 236, 68, 14); g.lineWidth = 4; g.strokeStyle = chrome(g, 0, 22, 0, 90, d); g.stroke();
    const un = neonText('Diner', 46, T.h3, 236, 72, false); g.drawImage(un, 110, 20);
    /* clerestory and roof cap */
    g.fillStyle = chrome(g, 0, 98, 0, 110, d); rrect(g, 40, 98, 300, 14, 4); g.fill();
    g.fillStyle = d ? hs(T.h3, 30, 18) : hs(T.h3, 45, 82); g.fillRect(48, 101, 284, 6);
    g.save(); body(); g.clip();
    /* fascia enamel */
    const fa = g.createLinearGradient(0, top, 0, top + 30);
    fa.addColorStop(0, d ? hs(40, 25, 30) : hs(44, 60, 94)); fa.addColorStop(1, d ? hs(40, 25, 20) : hs(40, 45, 82));
    g.fillStyle = fa; g.fillRect(0, top, DINER.w, 30);
    g.fillStyle = hs(T.h1, T.s1, d ? 40 : 52); g.fillRect(0, top + 9, DINER.w, 4); g.fillRect(0, top + 17, DINER.w, 2);
    /* windows */
    const wy = top + 30, wh = 72;
    g.fillStyle = d ? '#222632' : '#8d95a3'; g.fillRect(0, wy, DINER.w, wh);
    for (let x = 18; x < 440; x += 47) {
      if (x > 175 && x < 230) continue;
      const ww = 41, gl = g.createLinearGradient(0, wy + 4, 0, wy + wh - 4);
      if (d) { gl.addColorStop(0, hs(42, 90, 62)); gl.addColorStop(0.6, hs(32, 85, 50)); gl.addColorStop(1, hs(22, 70, 34)); }
      else { gl.addColorStop(0, hs(hueLerp(195, T.h2, 0.3), 45, 82)); gl.addColorStop(0.55, hs(40, 70, 80)); gl.addColorStop(1, hs(25, 45, 56)); }
      g.fillStyle = gl; g.fillRect(x, wy + 4, ww, wh - 8);
      /* interior: pendant lamp, booth back, a customer */
      g.fillStyle = d ? 'rgba(255,250,220,0.95)' : 'rgba(255,250,230,0.8)'; g.beginPath(); g.ellipse(x + ww / 2, wy + 14, 6, 3, 0, 0, TAU); g.fill();
      g.fillStyle = d ? 'rgba(40,20,20,0.5)' : 'rgba(60,40,40,0.25)'; g.fillRect(x + ww / 2 - 0.5, wy + 4, 1, 8);
      g.fillStyle = hs(T.h1, T.s1, d ? 30 : 46); rrect(g, x + 3, wy + wh - 26, ww - 6, 22, 5); g.fill();
      if (hash1(x, 131) > 0.45) {
        g.fillStyle = d ? 'rgba(30,15,20,0.85)' : 'rgba(60,40,45,0.6)';
        const hx = x + 10 + hash1(x, 132) * 20; g.beginPath(); g.arc(hx, wy + wh - 34, 6, 0, TAU); g.fill(); g.fillRect(hx - 8, wy + wh - 28, 16, 12);
      }
      if (!d) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x + 6, wy + 4); g.lineTo(x + 16, wy + 4); g.lineTo(x + 2, wy + wh - 4); g.lineTo(x, wy + wh - 4); g.lineTo(x, wy + 14); g.fill(); }
      g.strokeStyle = chrome(g, x, 0, x + ww, 0, d); g.lineWidth = 2.5; g.strokeRect(x, wy + 4, ww, wh - 8);
    }
    /* belt stripe */
    g.fillStyle = chrome(g, 0, wy + wh, 0, wy + wh + 4, d); g.fillRect(0, wy + wh, DINER.w, 4);
    const belt = g.createLinearGradient(0, wy + wh + 4, 0, wy + wh + 20);
    belt.addColorStop(0, hs(T.h1, T.s1, d ? 42 : 60)); belt.addColorStop(1, hs(T.h1, T.s1, d ? 26 : 42));
    g.fillStyle = belt; g.fillRect(0, wy + wh + 4, DINER.w, 16);
    g.fillStyle = chrome(g, 0, wy + wh + 20, 0, wy + wh + 24, d); g.fillRect(0, wy + wh + 20, DINER.w, 4);
    /* fluted stainless lower body */
    const ly = wy + wh + 24;
    g.fillStyle = chrome(g, 0, ly, 0, base, d); g.fillRect(0, ly, DINER.w, base - ly);
    for (let y = ly + 3; y < base; y += 5) { g.fillStyle = d ? 'rgba(0,0,0,0.35)' : 'rgba(80,90,110,0.25)'; g.fillRect(0, y, DINER.w, 1.5); g.fillStyle = 'rgba(255,255,255,' + (d ? 0.12 : 0.5) + ')'; g.fillRect(0, y + 1.5, DINER.w, 1); }
    /* cylindrical shading on the rounded end, sky reflection on the left */
    const cyl = g.createLinearGradient(320, 0, 446, 0); cyl.addColorStop(0, 'rgba(0,0,0,0)'); cyl.addColorStop(1, d ? 'rgba(0,0,0,0.6)' : 'rgba(40,30,60,0.35)');
    g.fillStyle = cyl; g.fillRect(320, top, 130, base - top);
    const lft = g.createLinearGradient(12, 0, 80, 0); lft.addColorStop(0, d ? 'rgba(0,0,0,0.45)' : 'rgba(60,40,70,0.2)'); lft.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lft; g.fillRect(12, top, 70, base - top);
    g.restore();
    /* door */
    const dx = 182, dw = 44, dy = wy - 6;
    g.fillStyle = chrome(g, dx - 3, 0, dx + dw + 3, 0, d); g.fillRect(dx - 3, dy - 3, dw + 6, base - dy + 3);
    const dg = g.createLinearGradient(0, dy, 0, base);
    dg.addColorStop(0, d ? hs(42, 90, 66) : hs(195, 40, 80)); dg.addColorStop(1, d ? hs(25, 70, 36) : hs(30, 40, 60));
    g.fillStyle = dg; g.fillRect(dx + 4, dy + 4, dw - 8, base - dy - 30);
    g.fillStyle = hs(T.h1, T.s1, d ? 40 : 50); g.fillRect(dx + 4, base - 24, dw - 8, 20);
    g.fillStyle = d ? '#d8dbe6' : '#ffffff'; g.fillRect(dx + dw - 12, dy + 60, 3, 18);
    g.fillStyle = chrome(g, 0, base, 0, base + 8, d); g.fillRect(dx - 12, base, dw + 24, 7);
    /* outline */
    body(); g.lineWidth = 2; g.strokeStyle = d ? 'rgba(0,0,0,0.6)' : 'rgba(60,60,80,0.45)'; g.stroke();
    DINER_IMG = c;
    DINER_LIT = neonText('Diner', 46, T.h3, 236, 72, true);
    /* window glow for the night: soft warm band */
    const [gc, gg] = mk(DINER.w, DINER.h);
    const wg = gg.createLinearGradient(0, wy - 30, 0, wy + wh + 40);
    wg.addColorStop(0, 'rgba(255,190,90,0)'); wg.addColorStop(0.5, 'rgba(255,190,90,0.6)'); wg.addColorStop(1, 'rgba(255,190,90,0)');
    gg.fillStyle = wg; gg.fillRect(0, wy - 30, 440, wh + 70);
    gg.globalCompositeOperation = 'destination-in';
    const hz = gg.createLinearGradient(0, 0, 460, 0); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(0.1, 'rgba(0,0,0,1)'); hz.addColorStop(0.85, 'rgba(0,0,0,1)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
    gg.fillStyle = hz; gg.fillRect(0, 0, DINER.w, DINER.h);
    DINER_GLOW = gc;
  }

  /* ---------- drive-in screen, speaker posts, convertible ---------- */
  function buildDrive() {
    const T = th(), d = T.d, [c, g] = mk(DI.w, DI.h), ox = -DI.x, oy = -DI.y;
    g.translate(ox, oy);
    const steel = d ? hs(245, 22, 9) : hs(hueLerp(230, T.h2, 0.2), 14, 46);
    g.strokeStyle = steel; g.fillStyle = steel; g.lineWidth = 5;
    const sb = SCR.y + SCR.h, legs = [SCR.x + 30, SCR.x + SCR.w * 0.37, SCR.x + SCR.w * 0.63, SCR.x + SCR.w - 30];
    for (const lx of legs) { g.beginPath(); g.moveTo(lx, sb); g.lineTo(lx, HOR + 6); g.stroke(); }
    g.lineWidth = 2.2;
    for (let k = 0; k < legs.length - 1; k++) {
      for (let y = sb + 8; y < HOR - 20; y += 50) { g.beginPath(); g.moveTo(legs[k], y); g.lineTo(legs[k + 1], y + 44); g.moveTo(legs[k + 1], y); g.lineTo(legs[k], y + 44); g.stroke(); }
    }
    g.fillRect(SCR.x - 14, sb, SCR.w + 28, 8);
    /* screen frame */
    g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    g.fillStyle = d ? hs(40, 10, 22) : hs(40, 35, 90); g.fillRect(SCR.x - 12, SCR.y - 12, SCR.w + 24, SCR.h + 24); g.restore();
    g.strokeStyle = d ? 'rgba(0,0,0,0.5)' : 'rgba(120,100,90,0.5)'; g.lineWidth = 1.5; g.strokeRect(SCR.x - 12, SCR.y - 12, SCR.w + 24, SCR.h + 24);
    /* speaker posts */
    for (let i = 0; i < 9; i++) {
      const px = 748 + i * 62, by = HOR + 26 + (i % 2) * 6, ph = 30;
      g.fillStyle = d ? hs(245, 15, 12) : hs(230, 10, 40); g.fillRect(px - 1.5, by - ph, 3, ph);
      g.fillStyle = d ? hs(245, 15, 18) : hs(T.h3, 30, 70); rrect(g, px - 8, by - ph - 4, 16, 11, 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(px - 5, by - ph - 1, 10, 4);
    }
    DRIVE_IMG = c;
    /* film frame: a couple leaning in, silhouetted */
    const [fc, fg] = mk(SCR.w, SCR.h);
    fg.fillStyle = 'rgba(15,10,25,0.85)';
    const head = (x, y, flip) => {
      fg.save(); fg.translate(x, y); fg.scale(flip, 1);
      fg.beginPath(); fg.ellipse(0, 0, 22, 27, 0.15, 0, TAU); fg.fill();
      fg.beginPath(); fg.moveTo(16, 6); fg.lineTo(25, 12); fg.lineTo(15, 16); fg.fill();
      fg.beginPath(); fg.moveTo(-30, 80); fg.quadraticCurveTo(-34, 36, -6, 26); fg.lineTo(14, 26); fg.quadraticCurveTo(40, 40, 36, 80); fg.fill();
      fg.restore();
    };
    head(SCR.w / 2 - 34, SCR.h - 70, 1); head(SCR.w / 2 + 34, SCR.h - 74, -1);
    fg.beginPath(); fg.ellipse(SCR.w / 2 + 40, SCR.h - 104, 26, 16, 0.3, 0, TAU); fg.fill();
    FILM_IMG = fc;
    /* convertible, body and wheel separately so the body can bounce */
    const [bc, bg] = mk(CAR.w, CAR.h);
    const pth = () => {
      bg.beginPath(); bg.moveTo(8, 62); bg.quadraticCurveTo(10, 48, 30, 46); bg.lineTo(130, 44); bg.lineTo(210, 46); bg.lineTo(300, 42);
      bg.quadraticCurveTo(340, 38, 360, 20); bg.lineTo(368, 40); bg.lineTo(370, 76); bg.lineTo(318, 84);
      bg.arc(286, 86, 32, 0, Math.PI, true); bg.lineTo(104, 86); bg.arc(74, 86, 32, 0, Math.PI, true); bg.lineTo(10, 82); bg.closePath();
    };
    /* seats and passengers above the body line */
    bg.fillStyle = hs(T.h3, 40, d ? 30 : 88); rrect(bg, 150, 28, 46, 22, 8); bg.fill(); rrect(bg, 214, 30, 50, 20, 8); bg.fill();
    bg.fillStyle = d ? 'rgba(12,8,20,0.95)' : 'rgba(50,30,30,0.85)';
    bg.beginPath(); bg.arc(178, 22, 10, 0, TAU); bg.fill(); bg.beginPath(); bg.arc(234, 24, 9.5, 0, TAU); bg.fill();
    bg.beginPath(); bg.ellipse(240, 16, 11, 7, 0.4, 0, TAU); bg.fill();
    bg.fillStyle = hs(T.h1, 80, 55); bg.beginPath(); bg.arc(244, 12, 3.5, 0, TAU); bg.fill();
    /* windshield */
    bg.fillStyle = d ? 'rgba(150,180,220,0.25)' : 'rgba(220,240,255,0.55)';
    bg.beginPath(); bg.moveTo(118, 45); bg.lineTo(140, 14); bg.lineTo(148, 14); bg.lineTo(134, 45); bg.fill();
    bg.strokeStyle = chrome(bg, 118, 14, 148, 45, d); bg.lineWidth = 2.2; bg.stroke();
    /* folded top */
    bg.fillStyle = d ? '#d9d2c4' : '#f6efe1'; rrect(bg, 268, 34, 44, 12, 6); bg.fill();
    pth();
    const body = bg.createLinearGradient(0, 30, 0, 90);
    body.addColorStop(0, hs(T.h2, T.s2, d ? 46 : 74)); body.addColorStop(0.35, hs(T.h2, T.s2, d ? 34 : 58)); body.addColorStop(1, hs(T.h2, T.s2 * 0.9, d ? 16 : 36));
    bg.fillStyle = body; bg.fill(); bg.lineWidth = 1.5; bg.strokeStyle = 'rgba(0,0,0,0.45)'; bg.stroke();
    bg.save(); pth(); bg.clip();
    bg.fillStyle = 'rgba(255,255,255,0.55)'; bg.fillRect(20, 47, 330, 2.5);
    bg.fillStyle = d ? 'rgba(240,240,255,0.18)' : '#fbf8f0'; bg.beginPath(); bg.moveTo(190, 64); bg.quadraticCurveTo(300, 56, 362, 54); bg.lineTo(362, 66); bg.quadraticCurveTo(300, 68, 190, 70); bg.fill();
    bg.restore();
    bg.strokeStyle = chrome(bg, 0, 58, 0, 64, d); bg.lineWidth = 3; bg.beginPath(); bg.moveTo(40, 64); bg.lineTo(360, 58); bg.stroke();
    bg.fillStyle = chrome(bg, 0, 60, 0, 82, d); rrect(bg, 0, 64, 20, 18, 5); bg.fill(); rrect(bg, 356, 62, 22, 18, 5); bg.fill();
    bg.fillStyle = '#7a0d16'; rrect(bg, 358, 30, 9, 14, 3); bg.fill();
    bg.fillStyle = '#fff6d8'; bg.beginPath(); bg.arc(14, 54, 5, 0, TAU); bg.fill();
    CAR_BODY = bc;
    const [wc, wg] = mk(52, 52);
    wg.fillStyle = '#121216'; wg.beginPath(); wg.arc(26, 26, 25, 0, TAU); wg.fill();
    wg.fillStyle = '#f4f2ec'; wg.beginPath(); wg.arc(26, 26, 18, 0, TAU); wg.fill();
    wg.fillStyle = '#1b1b20'; wg.beginPath(); wg.arc(26, 26, 13, 0, TAU); wg.fill();
    const hub = wg.createRadialGradient(23, 23, 1, 26, 26, 11); hub.addColorStop(0, '#ffffff'); hub.addColorStop(0.6, '#a5adbb'); hub.addColorStop(1, '#4a5160');
    wg.fillStyle = hub; wg.beginPath(); wg.arc(26, 26, 11, 0, TAU); wg.fill();
    if (d) { wg.globalCompositeOperation = 'source-atop'; wg.fillStyle = 'rgba(0,0,20,0.45)'; wg.fillRect(0, 0, 52, 52); }
    CAR_WHEEL = wc;
  }

  /* ---------- jukebox ---------- */
  function buildJuke() {
    const T = th(), d = T.d, [c, g] = mk(JB.w * JB.k, JB.h * JB.k), cx = JB.cx, R = JB.R, aY = JB.top + R, sB = JB.h - 14;
    g.scale(JB.k, JB.k);
    const body = (inset) => { const r = R - inset; g.beginPath(); g.moveTo(cx - r, sB); g.lineTo(cx - r, aY); g.arc(cx, aY, r, Math.PI, 0); g.lineTo(cx + r, sB); g.closePath(); };
    const sh = g.createRadialGradient(cx, sB + 6, 4, cx, sB + 6, 110); sh.addColorStop(0, 'rgba(0,0,0,0.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, 0.12); g.fillStyle = sh; g.beginPath(); g.arc(cx, (sB + 6) / 0.12, 110, 0, TAU); g.fill(); g.restore();
    body(0);
    const wd = g.createLinearGradient(cx - R, 0, cx + R, 0);
    wd.addColorStop(0, hs(22, 55, d ? 10 : 18)); wd.addColorStop(0.3, hs(26, 55, d ? 26 : 40)); wd.addColorStop(0.55, hs(24, 50, d ? 20 : 32)); wd.addColorStop(1, hs(20, 55, d ? 7 : 14));
    g.fillStyle = wd; g.fill();
    g.save(); body(0); g.clip(); g.lineWidth = 1;
    for (let k = 0; k < 40; k++) {
      const x0 = cx - R + k * 4.2; g.strokeStyle = 'rgba(' + (k % 3 ? '0,0,0,0.12' : '255,220,170,0.08') + ')';
      g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= JB.h; y += 12) g.lineTo(x0 + (fbm(y / 60 + k * 0.3, 151, 3) - 0.5) * 8, y); g.stroke();
    }
    g.restore();
    /* tube channel (tubes are painted live) */
    g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.moveTo(cx - R + 7, sB - 14); g.lineTo(cx - R + 7, aY); g.arc(cx, aY, R - 7, Math.PI, 0); g.lineTo(cx + R - 7, sB - 14); g.stroke();
    /* dome glass with a peacock fan */
    const dr = R - 18;
    g.save(); g.beginPath(); g.moveTo(cx - dr, aY + 26); g.lineTo(cx - dr, aY); g.arc(cx, aY, dr, Math.PI, 0); g.lineTo(cx + dr, aY + 26); g.closePath(); g.clip();
    const dg = g.createRadialGradient(cx, aY + 20, 4, cx, aY, dr + 10);
    dg.addColorStop(0, hs(T.h3, 80, d ? 60 : 85)); dg.addColorStop(0.5, hs(T.h2, 70, d ? 40 : 70)); dg.addColorStop(1, hs(T.h1, 70, d ? 28 : 55));
    g.fillStyle = dg; g.fillRect(cx - dr, JB.top, dr * 2, R + 30);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2;
    for (let k = 0; k < 13; k++) { const a = Math.PI + (k + 0.5) / 13 * Math.PI; g.beginPath(); g.moveTo(cx, aY + 24); g.lineTo(cx + Math.cos(a) * dr, aY + Math.sin(a) * dr); g.stroke(); }
    for (let k = 0; k < 13; k++) { const a = Math.PI + (k + 0.5) / 13 * Math.PI; g.fillStyle = hs(k % 2 ? T.h1 : T.h3, 80, d ? 65 : 80, 0.8); g.beginPath(); g.arc(cx + Math.cos(a) * dr * 0.78, aY + Math.sin(a) * dr * 0.78, 4, 0, TAU); g.fill(); }
    g.restore();
    g.strokeStyle = chrome(g, cx - dr, 0, cx + dr, 0, d); g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - dr, aY + 26); g.lineTo(cx - dr, aY); g.arc(cx, aY, dr, Math.PI, 0); g.lineTo(cx + dr, aY + 26); g.stroke();
    /* record window */
    const rx0 = cx - 52, ry0 = aY + 30, rw = 104, rh = 62;
    g.fillStyle = d ? '#0c0a12' : '#2a2230'; rrect(g, rx0, ry0, rw, rh, 6); g.fill();
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#15131a' : '#26222c'; g.beginPath(); g.ellipse(cx, ry0 + 46 - k * 3, 40, 9, 0, 0, TAU); g.fill(); }
    g.fillStyle = hs(T.h1, 70, 50); g.beginPath(); g.ellipse(cx, ry0 + 31, 12, 3, 0, 0, TAU); g.fill();
    g.strokeStyle = chrome(g, 0, ry0, 0, ry0 + 40, d); g.lineWidth = 3; g.beginPath(); g.moveTo(rx0 + rw - 10, ry0 + 10); g.lineTo(cx + 10, ry0 + 28); g.stroke();
    const gls = g.createLinearGradient(rx0, ry0, rx0 + rw, ry0 + rh); gls.addColorStop(0, 'rgba(255,255,255,0.22)'); gls.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.fillStyle = gls; rrect(g, rx0, ry0, rw, rh, 6); g.fill();
    g.strokeStyle = chrome(g, rx0, 0, rx0 + rw, 0, d); g.lineWidth = 3; rrect(g, rx0, ry0, rw, rh, 6); g.stroke();
    /* title strips */
    const ty = ry0 + rh + 6;
    g.fillStyle = d ? hs(45, 40, 60) : hs(45, 60, 92); rrect(g, cx - 54, ty, 108, 22, 3); g.fill();
    g.strokeStyle = 'rgba(120,40,40,0.5)'; g.lineWidth = 1;
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const x = cx - 50 + k * 21; g.strokeRect(x, ty + 3 + r * 9, 18, 7); g.beginPath(); g.moveTo(x + 3, ty + 6.5 + r * 9); g.lineTo(x + 14, ty + 6.5 + r * 9); g.stroke(); }
    /* speaker grille */
    const gy = ty + 28, gh = sB - gy - 10;
    g.fillStyle = hs(T.h1, T.s1 * 0.8, d ? 18 : 34); rrect(g, cx - 58, gy, 116, gh, 8); g.fill();
    g.fillStyle = chrome(g, cx - 58, 0, cx + 58, 0, d);
    for (let x = cx - 54; x < cx + 56; x += 8) g.fillRect(x, gy + 2, 3, gh - 4);
    const em = g.createRadialGradient(cx - 4, gy + gh / 2 - 4, 2, cx, gy + gh / 2, 16); em.addColorStop(0, '#fff'); em.addColorStop(0.5, '#c9a74a'); em.addColorStop(1, '#6e5418');
    g.fillStyle = em; g.beginPath(); g.arc(cx, gy + gh / 2, 15, 0, TAU); g.fill();
    g.strokeStyle = chrome(g, cx - 58, 0, cx + 58, 0, d); g.lineWidth = 3; rrect(g, cx - 58, gy, 116, gh, 8); g.stroke();
    /* plinth and crest */
    g.fillStyle = chrome(g, 0, sB - 4, 0, sB + 10, d); rrect(g, cx - R - 4, sB - 4, R * 2 + 8, 14, 3); g.fill();
    g.fillStyle = chrome(g, cx - 14, 0, cx + 14, 0, d); g.beginPath(); g.moveTo(cx - 14, JB.top + 4); g.lineTo(cx, JB.top - 14); g.lineTo(cx + 14, JB.top + 4); g.closePath(); g.fill();
    body(0); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2; g.stroke();
    JUKE_IMG = c;
  }
  function archPt(u) {
    const r = JB.R - 7, aY = JB.top + JB.R, y0 = JB.h - 28, Ls = y0 - aY, La = Math.PI * r, d = clamp(u, 0, 1) * (2 * Ls + La);
    if (d < Ls) return [JB.cx - r, y0 - d];
    if (d < Ls + La) { const a = Math.PI + (d - Ls) / r; return [JB.cx + Math.cos(a) * r, aY + Math.sin(a) * r]; }
    return [JB.cx + r, aY + (d - Ls - La)];
  }

  /* ---------- small sprites: record, notes, bulbs ---------- */
  function buildSmall() {
    const T = th(), d = T.d;
    let [c, g] = mk(128, 128);
    const vy = g.createRadialGradient(64, 64, 10, 64, 64, 62); vy.addColorStop(0, '#202024'); vy.addColorStop(1, '#0b0b0e');
    g.fillStyle = vy; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill();
    g.lineWidth = 0.6;
    for (let r = 24; r < 61; r += 1.6) { g.strokeStyle = 'rgba(255,255,255,' + (0.03 + hash1(r * 10, 171) * 0.05).toFixed(3) + ')'; g.beginPath(); g.arc(64, 64, r, 0, TAU); g.stroke(); }
    g.fillStyle = hs(T.h1, T.s1, 52); g.beginPath(); g.arc(64, 64, 21, 0, TAU); g.fill();
    g.fillStyle = hs(T.h1, T.s1, 36); g.fillRect(44, 60, 40, 2);
    g.fillStyle = '#fff6e0'; g.fillRect(50, 52, 28, 3); g.beginPath(); g.arc(64, 64, 2.4, 0, TAU); g.fill();
    RECORD_IMG = c;
    NOTE_IMG = [];
    for (const h of [T.h1, T.h2, T.h3]) for (let kind = 0; kind < 2; kind++) {
      [c, g] = mk(64, 64);
      g.shadowColor = d ? hs(h, 100, 60) : 'rgba(255,255,255,0.9)'; g.shadowBlur = d ? 12 : 8;
      g.fillStyle = hs(h, 80, d ? 68 : 52); g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.lineCap = 'round';
      if (kind === 0) {
        g.beginPath(); g.ellipse(24, 46, 9, 6.5, -0.4, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(32, 44); g.lineTo(32, 12); g.quadraticCurveTo(36, 22, 46, 24); g.stroke();
      } else {
        g.beginPath(); g.ellipse(18, 48, 8, 6, -0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(44, 42, 8, 6, -0.4, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(25.5, 46); g.lineTo(25.5, 16); g.lineTo(51.5, 10); g.lineTo(51.5, 40); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(25.5, 17); g.lineTo(51.5, 11); g.stroke();
      }
      NOTE_IMG.push(c);
    }
    BULB_IMG = [];
    for (const h of [T.h1, T.h3, 45]) {
      [c, g] = mk(40, 40);
      const b = g.createRadialGradient(20, 20, 1, 20, 20, 20); b.addColorStop(0, hs(h, 100, 92, 1)); b.addColorStop(0.2, hs(h, 100, 70, 0.7)); b.addColorStop(1, hs(h, 100, 60, 0));
      g.fillStyle = b; g.fillRect(0, 0, 40, 40); BULB_IMG.push(c);
    }
  }

  let fontReady = false, fontTries = 0, fontNext = 0;
  function pollFont(t) {
    if (fontReady || fontTries > 25 || t < fontNext || typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
    fontTries++; fontNext = t + 1.2;
    document.fonts.load('48px Pacifico').then((list) => { if (list && list.length && !fontReady) { fontReady = true; dirty = true; } }).catch(() => {});
  }
  function rebuild() {
    TH = readTheme(); lastStops = api.stops; lastDark = api.dark; dirty = false;
    BG_OUT = buildOut(); BG_IN = buildIn(); FLOOR_IN = buildFloor(Z_IN, false); FLOOR_OUT = buildFloor(Z_OUT, true);
    buildSign(); buildDiner(); buildDrive(); buildJuke(); buildSmall();
  }
  function ensure() { if (dirty || !BG_OUT || api.stops !== lastStops || api.dark !== lastDark) rebuild(); }
  const outdoor = () => on('diner') || on('drivein') || !(on('checker') || on('jukebox') || on('neon'));

  /* ---------- per-frame: backdrop ---------- */
  let clouds = null;
  function backdrop(t, dt) {
    ensure(); pollFont(t);
    const T = TH, d = T.d;
    if (outdoor()) {
      ctx.drawImage(BG_OUT, 0, 0);
      if (d) {
        ctx.fillStyle = '#fff';
        for (const s of TW) { ctx.globalAlpha = clamp((0.5 + 0.5 * Math.sin(t * (1.2 + s.r) + s.p)) * (0.35 + L.treble * 0.6) * (1 - s.y / HOR), 0, 1); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      } else if (api.CLOUD_IMG && api.CLOUD_IMG.length) {
        if (!clouds) clouds = [0, 1, 2].map((i) => ({ img: api.CLOUD_IMG[i % api.CLOUD_IMG.length], x: hash1(i, 191) * W, y: 20 + i * 34, s: 0.7 - i * 0.12, v: 4 + i * 2 }));
        ctx.globalAlpha = 0.55;
        for (const c of clouds) { const w = c.img.width * c.s, h = c.img.height * c.s; c.x += c.v * dt * (1 + L.mid * 0.5); if (c.x > W + 30) c.x = -w - 30; ctx.drawImage(c.img, c.x, c.y, w, h); }
        ctx.globalAlpha = 1;
      }
      /* the horizon breathes with the bass */
      const a = (d ? 0.12 : 0.1) + L.bass * 0.18 * I();
      const hg = ctx.createRadialGradient(W / 2, HOR, 10, W / 2, HOR, W * 0.45);
      hg.addColorStop(0, d ? hs(hueLerp(320, T.h1, 0.5), 90, 60, a) : hs(30, 100, 90, a)); hg.addColorStop(1, hs(30, 100, 80, 0));
      ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over'; ctx.fillStyle = hg; ctx.fillRect(0, HOR - W * 0.3, W, W * 0.45); ctx.restore();
    } else {
      ctx.drawImage(BG_IN, 0, 0);
      /* spinning records on the wall; the sheen stays put while the disc turns */
      const rot = t * TAU * 0.4 * (1 + L.bass * 0.4 * I());
      for (const [k, rx] of [[0, 410], [1, 870]]) {
        const ry = 222, r = 52 * (1 + L.beat * 0.025 * I());
        ctx.save(); ctx.translate(rx, ry); ctx.rotate(rot + k * 1.7); ctx.drawImage(RECORD_IMG, -r, -r, r * 2, r * 2); ctx.restore();
        const sh = ctx.createLinearGradient(rx - r, ry - r, rx + r, ry + r);
        sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,' + (0.1 + L.treble * 0.15).toFixed(3) + ')'); sh.addColorStop(0.6, 'rgba(255,255,255,0)');
        ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(rx, ry, r, 0, TAU); ctx.fill();
      }
    }
  }

  /* ---------- fx: checkerboard floor ---------- */
  function fxChecker(t) {
    ensure();
    const out = outdoor(), img = out ? FLOOR_OUT : FLOOR_IN;
    ctx.drawImage(img, 0, HOR);
    const T = TH, d = T.d, cy = out ? (OUT_EDGE + H) / 2 + 10 : HOR + (H - HOR) * 0.5, a = (d ? 0.14 : 0.1) + L.bass * (d ? 0.25 : 0.16) * I() + L.beat * 0.06;
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'soft-light';
    ctx.translate(W / 2, cy); ctx.scale(1, 0.3);
    const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, 460);
    pg.addColorStop(0, d ? hs(T.h1, 90, 65, a) : hs(45, 100, 97, a * 3)); pg.addColorStop(1, hs(T.h1, 90, 65, 0));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 460, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ---------- fx: diner ---------- */
  let dinerFlick = 1;
  function fxDiner(t) {
    ensure();
    const T = TH, d = T.d;
    if (d) {
      /* light from the windows spilling onto the lot */
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const sp = ctx.createLinearGradient(0, HOR + 10, 0, HOR + 90);
      sp.addColorStop(0, 'rgba(255,170,80,' + (0.16 + L.bass * 0.08).toFixed(3) + ')'); sp.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(DINER.x + 30, HOR + 12); ctx.lineTo(DINER.x + 430, HOR + 12); ctx.lineTo(DINER.x + 520, HOR + 90); ctx.lineTo(DINER.x - 40, HOR + 90); ctx.fill();
      ctx.restore();
    }
    ctx.drawImage(DINER_IMG, DINER.x, DINER.y);
    if (d) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3 + L.bass * 0.25 * I(); ctx.drawImage(DINER_GLOW, DINER.x, DINER.y); ctx.restore(); }
    /* the roof sign flickers on the beat, and stutters now and then */
    dinerFlick = vnoise(t * 6, 211) < 0.1 ? 0.25 : 1;
    const a = clamp((d ? 0.78 : 0.62) * dinerFlick + L.beat * 0.3 * I(), 0, 1);
    ctx.save(); ctx.globalAlpha = a; if (d) ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(DINER_LIT, DINER.x + 110, DINER.y + 20); ctx.restore();
    /* chasing marquee bulbs around the sign board */
    const bx = DINER.x + 110, by = DINER.y + 22, bw = 236, bh = 68, n = 26, ph = Math.floor(t * 6);
    for (let i = 0; i < n; i++) {
      const u = i / n, per = 2 * (bw + bh), dd = u * per;
      let x, y;
      if (dd < bw) { x = bx + dd; y = by; } else if (dd < bw + bh) { x = bx + bw; y = by + dd - bw; } else if (dd < 2 * bw + bh) { x = bx + bw - (dd - bw - bh); y = by + bh; } else { x = bx; y = by + bh - (dd - 2 * bw - bh); }
      const lit = (i + ph) % 3 === 0 ? 1 : 0.3 + L.beat * 0.5;
      ctx.globalAlpha = clamp(lit * (d ? 0.95 : 0.75), 0, 1); ctx.drawImage(BULB_IMG[2], x - 7, y - 7, 14, 14);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- fx: drive-in ---------- */
  function fxDrive(t) {
    ensure();
    const T = TH, d = T.d, Iv = I();
    if (d) {
      const ha = 0.16 + L.bass * 0.16 * Iv + L.beat * 0.08;
      const hg = ctx.createRadialGradient(SCR.x + SCR.w / 2, SCR.y + SCR.h / 2, 40, SCR.x + SCR.w / 2, SCR.y + SCR.h / 2, 330);
      hg.addColorStop(0, hs(hueLerp(210, T.h2, 0.3), 60, 70, ha)); hg.addColorStop(1, hs(220, 60, 60, 0));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hg; ctx.fillRect(SCR.x - 330, SCR.y - 260, SCR.w + 660, 620); ctx.restore();
    }
    ctx.drawImage(DRIVE_IMG, DI.x, DI.y);
    /* the picture: projected light, drifting colour, a flicker of film */
    const fl = 0.93 + 0.07 * hash1(Math.floor(t * 24), 221) + L.beat * 0.06;
    ctx.save(); ctx.beginPath(); ctx.rect(SCR.x, SCR.y, SCR.w, SCR.h); ctx.clip();
    const base = ctx.createLinearGradient(0, SCR.y, 0, SCR.y + SCR.h);
    base.addColorStop(0, d ? hs(210, 45, 78 * fl) : hs(45, 50, 94)); base.addColorStop(1, d ? hs(hueLerp(330, T.h1, 0.5), 55, 62 * fl) : hs(20, 55, 86));
    ctx.fillStyle = base; ctx.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
    for (let k = 0; k < 3; k++) {
      const h = [T.h1, T.h2, T.h3][k], bx = SCR.x + SCR.w * (0.5 + 0.38 * Math.sin(t * 0.21 + k * 2.1)), by = SCR.y + SCR.h * (0.4 + 0.25 * Math.cos(t * 0.17 + k * 1.3)), r = 90 + L.mid * 50 * Iv;
      const bg = ctx.createRadialGradient(bx, by, 4, bx, by, r);
      bg.addColorStop(0, hs(h, 80, d ? 62 : 75, d ? 0.45 : 0.35)); bg.addColorStop(1, hs(h, 80, 70, 0));
      ctx.fillStyle = bg; ctx.fillRect(SCR.x, SCR.y, SCR.w, SCR.h);
    }
    ctx.globalAlpha = d ? 0.85 : 0.45; ctx.drawImage(FILM_IMG, SCR.x, SCR.y + L.bass * 2 * Iv); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let k = 0; k < 3; k++) { const x = SCR.x + hash1(Math.floor(t * 12) + k * 7, 223) * SCR.w; ctx.fillRect(x, SCR.y, 1, SCR.h); }
    ctx.restore();
    /* the convertible: body bounces on the bass, tail lights flare on the beat */
    const cx = CAR.x, cy = CAR.base - 104, bounce = -(L.bass * 3 + L.beat * 2) * Iv;
    const sh = ctx.createRadialGradient(cx + 190, CAR.base, 10, cx + 190, CAR.base, 200);
    sh.addColorStop(0, d ? 'rgba(0,0,0,0.6)' : 'rgba(40,30,50,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(0, CAR.base); ctx.scale(1, 0.06); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx + 190, 0, 200, 0, TAU); ctx.fill(); ctx.restore();
    ctx.drawImage(CAR_BODY, cx, cy + bounce);
    ctx.drawImage(CAR_WHEEL, cx + 74 - 26, cy + 86 - 26 + 18 - 18); ctx.drawImage(CAR_WHEEL, cx + 286 - 26, cy + 86 - 26);
    const tl = clamp(0.35 + L.beat * 0.7 + L.bass * 0.2, 0, 1);
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    const tg = ctx.createRadialGradient(cx + 362, cy + 37 + bounce, 1, cx + 362, cy + 37 + bounce, 26);
    tg.addColorStop(0, 'rgba(255,60,60,' + tl.toFixed(3) + ')'); tg.addColorStop(1, 'rgba(255,30,40,0)');
    ctx.fillStyle = tg; ctx.fillRect(cx + 330, cy + 5 + bounce, 64, 64);
    if (d) {
      const hl = ctx.createRadialGradient(cx + 14, cy + 54 + bounce, 1, cx + 14, cy + 54 + bounce, 40);
      hl.addColorStop(0, 'rgba(255,245,210,0.7)'); hl.addColorStop(1, 'rgba(255,245,210,0)');
      ctx.fillStyle = hl; ctx.fillRect(cx - 30, cy + 14 + bounce, 80, 80);
    }
    ctx.restore();
  }

  /* ---------- fx: jukebox ---------- */
  const BUB = Array.from({ length: 22 }, (_, i) => ({ u: hash1(i, 231), side: i % 2, s: 0.6 + hash1(i, 232) * 0.8, r: 1.6 + hash1(i, 233) * 1.8 }));
  function fxJuke(t, dt) {
    ensure();
    const T = TH, d = T.d, Iv = I(), K = JB.k, ox = jx(), oy = JB.base - JB.h * K;
    const pulse = clamp(0.55 + L.bass * 0.45 * Iv + L.beat * 0.25, 0, 1.2);
    /* halo on wall and floor */
    ctx.save(); ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
    const hg = ctx.createRadialGradient(ox + JB.cx * K, oy + 140 * K, 20, ox + JB.cx * K, oy + 140 * K, 280);
    hg.addColorStop(0, hs(T.h1, 90, d ? 55 : 80, (d ? 0.3 : 0.28) * pulse)); hg.addColorStop(1, hs(T.h1, 90, 60, 0));
    ctx.fillStyle = hg; ctx.fillRect(ox + JB.cx * K - 280, oy - 100, 560, 560);
    ctx.translate(ox + JB.cx * K, JB.base + 4); ctx.scale(1, 0.22);
    const fg = ctx.createRadialGradient(0, 0, 5, 0, 0, 170);
    fg.addColorStop(0, hs(T.h3, 90, d ? 60 : 85, (d ? 0.4 : 0.35) * pulse)); fg.addColorStop(1, hs(T.h3, 90, 60, 0));
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 170, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.drawImage(JUKE_IMG, ox, oy);
    /* glowing arch tubes */
    ctx.save(); ctx.translate(ox, oy); ctx.scale(K, K);
    const r = JB.R - 7, aY = JB.top + JB.R, y0 = JB.h - 28;
    const tube = () => { ctx.beginPath(); ctx.moveTo(JB.cx - r, y0); ctx.lineTo(JB.cx - r, aY); ctx.arc(JB.cx, aY, r, Math.PI, 0); ctx.lineTo(JB.cx + r, y0); };
    const shift = (t * 30) % 360;
    const tg = ctx.createLinearGradient(JB.cx - r, aY + 60, JB.cx + r, JB.top);
    tg.addColorStop(0, hs(T.h1 + shift * 0.1, 95, 50 + pulse * 18)); tg.addColorStop(0.5, hs(T.h3, 95, 52 + pulse * 18)); tg.addColorStop(1, hs(T.h2, 95, 50 + pulse * 18));
    if (d) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 * pulse; ctx.lineWidth = 26; ctx.strokeStyle = tg; tube(); ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.lineWidth = 11; ctx.strokeStyle = tg; ctx.lineCap = 'round'; tube(); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + pulse * 0.3).toFixed(3) + ')'; tube(); ctx.stroke();
    /* bubbles rise up both sides */
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const b of BUB) {
      b.u = (b.u + dt * 0.06 * b.s * (1 + L.mid * 1.5 * Iv)) % 0.5;
      const u = b.side ? 1 - b.u : b.u, [x, y] = archPt(u);
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(b.u / 0.5 * Math.PI); ctx.beginPath(); ctx.arc(x, y, b.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    /* dome light and grille glow */
    ctx.globalCompositeOperation = d ? 'lighter' : 'screen';
    const dg = ctx.createRadialGradient(JB.cx, aY + 10, 4, JB.cx, aY, 70);
    dg.addColorStop(0, hs(T.h3, 100, 80, 0.25 + pulse * 0.25)); dg.addColorStop(1, hs(T.h3, 100, 60, 0));
    ctx.fillStyle = dg; ctx.fillRect(JB.cx - 70, aY - 70, 140, 110);
    ctx.restore();
    if (L.beat > 0.8) glint(ox + JB.cx * K, oy + (JB.top - 14) * K, 16 * L.beat, 0.8);
  }

  /* ---------- fx: neon sign and string lights ---------- */
  let chase = 0;
  function fxNeon(t) {
    ensure();
    const T = TH, d = T.d, Iv = I(), ax = W / 2, ay = 22;
    /* festoon wires */
    const spans = [[-20, 14, ax, ay, 60], [ax, ay, W + 20, 14, 60]];
    ctx.strokeStyle = d ? 'rgba(20,16,30,0.9)' : 'rgba(60,50,60,0.6)'; ctx.lineWidth = 1.4;
    for (const [x0, y0, x1, y1, sag] of spans) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); ctx.stroke(); }
    /* hanging sign */
    const sx = SIGN.x, sy = SIGN.y + Math.sin(t * 1.3) * 1.5;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(sx + 60, sy + 2); ctx.moveTo(ax, ay); ctx.lineTo(sx + SIGN.w - 60, sy + 2); ctx.stroke();
    ctx.drawImage(SIGN_PANEL, sx - 30, sy - 30);
    ctx.drawImage(SIGN_UNLIT, sx - 30, sy - 30);
    const flick = vnoise(t * 7, 241) < 0.08 ? 0.2 : 1;
    const a = clamp((d ? 0.82 : 0.75) * flick + L.bass * 0.15 * Iv + L.beat * 0.25, 0, 1);
    ctx.save(); if (d) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a; ctx.drawImage(SIGN_LIT, sx - 30, sy - 30);
    ctx.globalAlpha = clamp(0.5 + L.beat * 0.5 + L.treble * 0.3, 0, 1); ctx.drawImage(SWOOSH_LIT, sx - 30, sy - 30);
    /* bulbs along the wires: alternate sets swap on each beat */
    ctx.globalAlpha = 1;
    let k = 0;
    for (const [x0, y0, x1, y1, sag] of spans) {
      const qx = (x0 + x1) / 2, qy = (y0 + y1) / 2 + sag * 2;
      for (let i = 1; i < 16; i++) {
        const u = i / 16, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * qx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * qy + u * u * y1;
        if (x > sx - 10 && x < sx + SIGN.w + 10 && y > sy - 6) { k++; continue; }
        const lit = ((k + chase) % 2 === 0 ? 1 : 0.45) * (0.7 + L.bass * 0.3 * Iv), sz = (d ? 30 : 20) * (0.8 + lit * 0.4);
        ctx.globalAlpha = clamp(lit, 0, 1); ctx.drawImage(BULB_IMG[k % 3], x - sz / 2, y + 4 - sz / 2, sz, sz);
        ctx.globalAlpha = 1; ctx.fillStyle = hs([T.h1, T.h3, 45][k % 3], 90, d ? 80 : 70); ctx.beginPath(); ctx.ellipse(x, y + 5, 2.6, 3.6, 0, 0, TAU); ctx.fill();
        k++;
      }
    }
    ctx.restore();
  }

  /* ---------- overlay: floating notes and confetti ---------- */
  const notes = [], confetti = [];
  let spawnAcc = 0;
  function spawnNote(burst) {
    if (notes.length > 34) return;
    const fromJuke = on('jukebox') && Math.random() < 0.6;
    const x = fromJuke ? jx() + JB.cx * JB.k + (Math.random() - 0.5) * 60 : 160 + Math.random() * (W - 320);
    const y = fromJuke ? JB.base - (JB.h - 30) * JB.k : HOR + 20 + Math.random() * 60;
    notes.push({ x, y, vx: (Math.random() - 0.5) * 20 + (fromJuke ? (jx() > W / 2 ? -18 : 18) : 0), vy: -(28 + Math.random() * 30) * (burst ? 1.4 : 1), ph: Math.random() * TAU, rot: (Math.random() - 0.5) * 0.6, life: 1, dur: 4 + Math.random() * 3, img: Math.floor(Math.random() * 6), s: 0.55 + Math.random() * 0.5 });
  }
  function spawnConfetti(n) {
    for (let i = 0; i < n && confetti.length < 50; i++) {
      confetti.push({ x: Math.random() * W, y: -10 - Math.random() * 40, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 50, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, life: 1, h: Math.floor(Math.random() * 3), w: 4 + Math.random() * 4 });
    }
  }
  function fxNotes(t, dt) {
    ensure();
    const T = TH, d = T.d, Iv = I();
    spawnAcc += dt * (0.7 + L.treble * 2.2 * Iv);
    while (spawnAcc > 1) { spawnAcc -= 1; spawnNote(false); }
    ctx.save();
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      n.ph += dt * 2; n.x += (n.vx + Math.sin(n.ph) * 16) * dt; n.y += n.vy * dt; n.life -= dt / n.dur;
      if (n.life <= 0 || n.y < -40) { notes.splice(i, 1); continue; }
      const a = Math.sin(Math.min(1, n.life) * Math.PI) * (0.75 + L.beat * 0.25), sz = 52 * n.s * (1 + L.beat * 0.15 * Iv);
      ctx.globalAlpha = clamp(a, 0, 1); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(n.x, n.y); ctx.rotate(n.rot + Math.sin(n.ph * 0.7) * 0.2); ctx.drawImage(NOTE_IMG[n.img % NOTE_IMG.length], -sz / 2, -sz / 2, sz, sz);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const hues = [T.h1, T.h2, T.h3];
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += (c.vx + Math.sin(t * 3 + i) * 10) * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt / 5;
      if (c.life <= 0 || c.y > H * 0.66) { confetti.splice(i, 1); continue; }
      ctx.globalAlpha = clamp(c.life * 1.5, 0, 1) * (c.y > H * 0.55 ? (H * 0.66 - c.y) / (H * 0.11) : 1);
      ctx.fillStyle = hs(hues[c.h], 85, d ? 66 : 58);
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.scale(1, Math.cos(c.rot * 1.7)); ctx.fillRect(-c.w / 2, -c.w * 0.3, c.w, c.w * 0.6); ctx.restore();
    }
    ctx.globalAlpha = 1;
    /* twinkles near the top on the treble */
    if (L.treble > 0.25) {
      for (let k = 0; k < 3; k++) {
        const s = Math.floor(t * 3) * 3 + k, a = (L.treble - 0.25) * 1.3 * (0.5 + 0.5 * Math.sin(t * 9 + k));
        if (a > 0.05) glint(hash1(s, 251) * W, 30 + hash1(s, 252) * HOR * 0.8, 6 + hash1(s, 253) * 8, clamp(a, 0, 1));
      }
    }
    ctx.restore();
  }

  function onBeat() {
    chase++;
    if (on('notes')) { spawnNote(true); if (Math.random() < 0.6) spawnNote(true); if (Math.random() < 0.5) spawnConfetti(4 + Math.floor(Math.random() * 5)); }
  }

  /* ---------- props ---------- */
  const T0 = () => th();
  function gem(x, y, r, t, fx, k) {
    const b = clamp((0.5 + 0.5 * Math.sin(t * 3 + k * 1.9)) * 0.6 + fx.beat * 0.7 + fx.sparkle * 0.4, 0, 1);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, 'hsl(200 60% ' + (78 + b * 18).toFixed(0) + '%)'); g.addColorStop(1, 'hsl(220 30% 55%)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (b > 0.8) glint(x, y, r * (2.5 + b * 3), b);
  }
  function drawCatEye(t, fx) {
    const T = T0();
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const frame = (s) => { ctx.beginPath(); ctx.moveTo(s * 0.045, -0.06); ctx.bezierCurveTo(s * 0.16, -0.1, s * 0.36, -0.11, s * 0.52, -0.2);
      ctx.bezierCurveTo(s * 0.5, -0.04, s * 0.46, 0.08, s * 0.36, 0.13); ctx.bezierCurveTo(s * 0.26, 0.17, s * 0.12, 0.16, s * 0.07, 0.09); ctx.bezierCurveTo(s * 0.04, 0.04, s * 0.035, -0.02, s * 0.045, -0.06); ctx.closePath(); };
    const lens = (s) => { ctx.beginPath(); ctx.moveTo(s * 0.075, -0.04); ctx.bezierCurveTo(s * 0.18, -0.07, s * 0.33, -0.075, s * 0.44, -0.12);
      ctx.bezierCurveTo(s * 0.43, -0.01, s * 0.4, 0.07, s * 0.33, 0.1); ctx.bezierCurveTo(s * 0.25, 0.135, s * 0.14, 0.13, s * 0.1, 0.075); ctx.bezierCurveTo(s * 0.075, 0.04, s * 0.068, 0, s * 0.075, -0.04); ctx.closePath(); };
    ctx.strokeStyle = hs(T.h1, 60, 22); ctx.lineWidth = 0.022;
    ctx.beginPath(); ctx.moveTo(-0.05, -0.04); ctx.quadraticCurveTo(0, -0.08, 0.05, -0.04); ctx.stroke();
    for (const s of [-1, 1]) {
      const fg = ctx.createLinearGradient(0, -0.2, 0, 0.17);
      fg.addColorStop(0, hs(T.h1, T.s1, 58)); fg.addColorStop(0.5, hs(T.h1, T.s1, 42)); fg.addColorStop(1, hs(T.h1, T.s1 * 0.8, 26));
      frame(s); ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = hs(T.h1, 60, 18); ctx.lineWidth = 0.008; ctx.stroke();
      const lg = ctx.createLinearGradient(0, -0.1, 0, 0.14); lg.addColorStop(0, 'rgba(255,230,240,0.35)'); lg.addColorStop(1, hs(T.h2, 50, 60, 0.28));
      lens(s); ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.005; ctx.stroke();
      ctx.save(); lens(s); ctx.clip();
      const sx = s * (0.1 + ((t * 0.25) % 1.4) * 0.3), a = 0.22 + fx.beat * 0.35 + fx.sparkle * 0.2;
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; ctx.beginPath(); ctx.moveTo(sx, -0.14); ctx.lineTo(sx + 0.05, -0.14); ctx.lineTo(sx - 0.04, 0.16); ctx.lineTo(sx - 0.09, 0.16); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(s * 0.12, -0.075); ctx.quadraticCurveTo(s * 0.3, -0.1, s * 0.46, -0.17); ctx.stroke();
      ctx.strokeStyle = hs(T.h1, 50, 25); ctx.lineWidth = 0.016; ctx.beginPath(); ctx.moveTo(s * 0.5, -0.12); ctx.lineTo(s * 0.54, -0.06); ctx.stroke();
      for (let k = 0; k < 4; k++) gem(s * (0.37 + k * 0.045), -0.115 - k * 0.022, 0.013 + k * 0.002, t, fx, k + (s > 0 ? 4 : 0));
    }
    ctx.restore();
  }
  function dots(x0, y0, x1, y1, r, step) {
    ctx.fillStyle = 'rgba(255,252,245,0.95)';
    for (let y = y0, row = 0; y < y1; y += step, row++) for (let x = x0 + (row % 2) * step / 2; x < x1; x += step) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  }
  function drawBow(t, fx) {
    const T = T0(), red = hs(T.h1, T.s1, 48), dk = hs(T.h1, T.s1, 26);
    ctx.save(); ctx.lineJoin = 'round';
    /* scarf headband */
    const band = () => { ctx.beginPath();
      for (let k = 0; k <= 24; k++) { const u = k / 24, x = -0.47 + 0.94 * u, y = 0.1 - 0.17 * Math.sin(Math.PI * u) - 0.035; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      for (let k = 24; k >= 0; k--) { const u = k / 24, x = -0.47 + 0.94 * u, y = 0.1 - 0.17 * Math.sin(Math.PI * u) + 0.035; ctx.lineTo(x, y); }
      ctx.closePath(); };
    const bg = ctx.createLinearGradient(0, -0.12, 0, 0.14); bg.addColorStop(0, hs(T.h1, T.s1, 58)); bg.addColorStop(1, dk);
    band(); ctx.fillStyle = bg; ctx.fill(); ctx.save(); band(); ctx.clip(); dots(-0.5, -0.12, 0.5, 0.16, 0.011, 0.045); ctx.restore();
    band(); ctx.strokeStyle = dk; ctx.lineWidth = 0.008; ctx.stroke();
    /* the bow, a little right of centre */
    const sc = 1 + fx.beat * 0.09, wig = Math.sin(t * 5) * 0.04 * (0.3 + fx.beat);
    ctx.translate(0.2, -0.08); ctx.rotate(0.18 + wig); ctx.scale(sc, sc);
    const tails = () => { ctx.beginPath(); ctx.moveTo(-0.02, 0.01); ctx.quadraticCurveTo(-0.08, 0.1, -0.12, 0.17); ctx.lineTo(-0.07, 0.165); ctx.lineTo(-0.05, 0.2); ctx.quadraticCurveTo(-0.02, 0.1, 0.01, 0.02);
      ctx.moveTo(0.02, 0.01); ctx.quadraticCurveTo(0.07, 0.1, 0.1, 0.18); ctx.lineTo(0.13, 0.15); ctx.lineTo(0.16, 0.17); ctx.quadraticCurveTo(0.1, 0.08, 0.04, 0.0); ctx.closePath(); };
    const lobes = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-0.08, -0.13, -0.22, -0.11, -0.2, 0.0); ctx.bezierCurveTo(-0.19, 0.1, -0.07, 0.07, 0, 0);
      ctx.bezierCurveTo(0.08, -0.13, 0.22, -0.11, 0.2, 0.0); ctx.bezierCurveTo(0.19, 0.1, 0.07, 0.07, 0, 0); ctx.closePath(); };
    for (const p of [tails, lobes]) {
      const lg = ctx.createRadialGradient(-0.05, -0.06, 0.01, 0, 0, 0.24); lg.addColorStop(0, hs(T.h1, T.s1, 64)); lg.addColorStop(0.6, red); lg.addColorStop(1, dk);
      p(); ctx.fillStyle = lg; ctx.fill(); ctx.save(); p(); ctx.clip(); dots(-0.24, -0.14, 0.24, 0.22, 0.014, 0.05); ctx.restore();
      p(); ctx.strokeStyle = dk; ctx.lineWidth = 0.008; ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.006;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.03, -0.01); ctx.quadraticCurveTo(s * 0.1, -0.04, s * 0.17, -0.02); ctx.moveTo(s * 0.03, 0.015); ctx.quadraticCurveTo(s * 0.1, 0.03, s * 0.16, 0.03); ctx.stroke(); }
    const kg = ctx.createLinearGradient(0, -0.04, 0, 0.05); kg.addColorStop(0, hs(T.h1, T.s1, 60)); kg.addColorStop(1, dk);
    ctx.fillStyle = kg; rrect(ctx, -0.035, -0.04, 0.07, 0.08, 0.02); ctx.fill(); ctx.strokeStyle = dk; ctx.lineWidth = 0.007; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + fx.beat * 0.4).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(-0.1, -0.05, 0.035, 0.012, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawPompadour(t, fx) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.translate(0, 0.1); ctx.scale(0.94, 1);
    const lift = fx.beat * 0.035;
    const hair = () => { ctx.beginPath(); ctx.moveTo(-0.44, 0.3); ctx.bezierCurveTo(-0.52, 0.1, -0.52, -0.1, -0.42, -0.22);
      ctx.bezierCurveTo(-0.32, -0.36 - lift, -0.16, -0.46 - lift, 0.02, -0.47 - lift); ctx.bezierCurveTo(0.2, -0.48 - lift, 0.3, -0.4 - lift, 0.24, -0.31 - lift * 0.6);
      ctx.bezierCurveTo(0.2, -0.26, 0.12, -0.27, 0.12, -0.24); ctx.bezierCurveTo(0.3, -0.24, 0.46, -0.18, 0.5, -0.02); ctx.bezierCurveTo(0.52, 0.1, 0.5, 0.2, 0.45, 0.3);
      ctx.lineTo(0.41, 0.3); ctx.bezierCurveTo(0.42, 0.16, 0.42, 0.06, 0.38, 0.0); ctx.bezierCurveTo(0.2, -0.06, -0.2, -0.06, -0.38, 0.0);
      ctx.bezierCurveTo(-0.42, 0.06, -0.42, 0.16, -0.4, 0.3); ctx.closePath(); };
    const hg = ctx.createLinearGradient(-0.3, -0.5, 0.3, 0.3); hg.addColorStop(0, '#3a2a22'); hg.addColorStop(0.45, '#17110f'); hg.addColorStop(1, '#070506');
    hair(); ctx.fillStyle = hg; ctx.fill();
    ctx.save(); hair(); ctx.clip();
    ctx.lineWidth = 0.006;
    for (let k = 0; k < 14; k++) {
      const o = k / 13; ctx.strokeStyle = 'rgba(' + (k % 3 ? '120,100,90,0.35' : '200,190,220,0.3') + ')';
      ctx.beginPath(); ctx.moveTo(-0.45 + o * 0.08, 0.25 - o * 0.15); ctx.bezierCurveTo(-0.42 + o * 0.1, -0.15 - o * 0.2, -0.1, -0.4 - lift + o * 0.08, 0.2 - o * 0.05, -0.36 - lift + o * 0.1); ctx.stroke();
    }
    /* pomade shine glides across, brighter on the beat */
    const sx = -0.4 + ((t * 0.3) % 1.6), sa = 0.22 + fx.beat * 0.45 + fx.sparkle * 0.2;
    const sg = ctx.createLinearGradient(sx - 0.1, 0, sx + 0.1, 0); sg.addColorStop(0, 'rgba(200,215,255,0)'); sg.addColorStop(0.5, 'rgba(220,230,255,' + sa.toFixed(2) + ')'); sg.addColorStop(1, 'rgba(200,215,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(-0.6, -0.6, 1.2, 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.moveTo(-0.3, -0.3 - lift); ctx.bezierCurveTo(-0.2, -0.42 - lift, 0.05, -0.45 - lift, 0.18, -0.4 - lift); ctx.stroke();
    ctx.restore();
    hair(); ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 0.008; ctx.stroke();
    /* the loose curl over the forehead swings with the beat */
    const sw = Math.sin(t * 4) * 0.02 + fx.beat * 0.03;
    ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 0.022;
    ctx.beginPath(); ctx.moveTo(0.1, -0.1); ctx.bezierCurveTo(0.14, -0.02, 0.06 + sw, 0.04, 0.03 + sw, 0.02); ctx.bezierCurveTo(0.0 + sw, 0.0, 0.03 + sw, -0.03, 0.06 + sw, -0.01); ctx.stroke();
    ctx.restore();
  }
  function drawSoda(t, fx) {
    const T = T0();
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(0, 0.14); ctx.rotate(-0.04 + Math.sin(t * 3) * 0.012 + fx.beat * 0.03); ctx.scale(1, 1 + fx.beat * 0.05);
    /* back wall of the cap, seen over the front edge */
    ctx.fillStyle = '#cfc8bd'; ctx.beginPath(); ctx.moveTo(-0.37, -0.3); ctx.quadraticCurveTo(0, -0.36, 0.37, -0.3); ctx.lineTo(0.3, -0.2); ctx.lineTo(-0.3, -0.2); ctx.closePath(); ctx.fill();
    const cap = () => { ctx.beginPath(); ctx.moveTo(-0.45, 0.06); ctx.bezierCurveTo(-0.45, -0.08, -0.42, -0.2, -0.38, -0.31);
      ctx.quadraticCurveTo(-0.18, -0.25, 0, -0.27); ctx.quadraticCurveTo(0.18, -0.25, 0.38, -0.31);
      ctx.bezierCurveTo(0.42, -0.2, 0.45, -0.08, 0.45, 0.06); ctx.quadraticCurveTo(0, -0.03, -0.45, 0.06); ctx.closePath(); };
    const pg = ctx.createLinearGradient(-0.45, -0.3, 0.45, 0.06); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.55, '#f4f1eb'); pg.addColorStop(1, '#d5cfc4');
    cap(); ctx.fillStyle = pg; ctx.fill();
    ctx.save(); cap(); ctx.clip();
    /* paper volume: shaded flanks, a soft centre crease */
    const sd = ctx.createLinearGradient(-0.45, 0, 0.45, 0); sd.addColorStop(0, 'rgba(80,70,90,0.22)'); sd.addColorStop(0.25, 'rgba(0,0,0,0)'); sd.addColorStop(0.75, 'rgba(0,0,0,0)'); sd.addColorStop(1, 'rgba(80,70,90,0.3)');
    ctx.fillStyle = sd; ctx.fillRect(-0.5, -0.35, 1, 0.45);
    const cr = ctx.createLinearGradient(-0.05, 0, 0.05, 0); cr.addColorStop(0, 'rgba(0,0,0,0)'); cr.addColorStop(0.5, 'rgba(90,80,80,0.16)'); cr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cr; ctx.fillRect(-0.05, -0.3, 0.1, 0.2);
    /* turned-up cuff with two stripes */
    ctx.beginPath(); ctx.moveTo(-0.47, -0.08); ctx.quadraticCurveTo(0, -0.17, 0.47, -0.08); ctx.lineTo(0.47, 0.08); ctx.quadraticCurveTo(0, -0.01, -0.47, 0.08); ctx.closePath();
    const cf = ctx.createLinearGradient(0, -0.15, 0, 0.06); cf.addColorStop(0, '#fbf9f4'); cf.addColorStop(1, '#ddd6ca');
    ctx.fillStyle = cf; ctx.fill(); ctx.strokeStyle = 'rgba(120,110,100,0.5)'; ctx.lineWidth = 0.006; ctx.stroke();
    for (const [o, h, sat] of [[-0.085, T.h1, T.s1], [-0.05, T.h2, T.s2]]) { ctx.strokeStyle = hs(h, sat, 50); ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.47, o + 0.045); ctx.quadraticCurveTo(0, o - 0.045, 0.47, o + 0.045); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-0.5, -0.115, 1, 0.012);
    ctx.restore();
    cap(); ctx.strokeStyle = 'rgba(110,100,95,0.75)'; ctx.lineWidth = 0.008; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(-0.34, -0.285); ctx.quadraticCurveTo(-0.16, -0.24, -0.02, -0.26); ctx.stroke();
    /* emblem pin */
    const ey = -0.17, eg = ctx.createRadialGradient(-0.015, ey - 0.015, 0.005, 0, ey, 0.06); eg.addColorStop(0, hs(T.h1, T.s1, 66)); eg.addColorStop(1, hs(T.h1, T.s1, 36));
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, ey, 0.055, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.008; ctx.stroke();
    ctx.save(); ctx.translate(0, ey + 0.002); ctx.scale(0.01, 0.01); ctx.fillStyle = '#fff'; ctx.font = 'bold 4.2px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SODA', 0, 0); ctx.restore();
    if (fx.beat > 0.6) glint(0.03, ey - 0.03, 0.06 * fx.beat, fx.beat);
    ctx.restore();
  }
  function rose(x, y, r, h, s, t, k) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, hs(h, s, 72)); g.addColorStop(0.7, hs(h, s, 50)); g.addColorStop(1, hs(h, s, 32));
    ctx.fillStyle = g; ctx.beginPath();
    for (let p = 0; p < 6; p++) { const a = p / 6 * TAU + k; ctx.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.5, y + Math.sin(a) * r * 0.55); ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, 0, TAU); }
    ctx.fill();
    ctx.strokeStyle = hs(h, s, 28, 0.7); ctx.lineWidth = r * 0.07;
    for (let i = 0; i < 4; i++) { const rr = r * (0.75 - i * 0.17); ctx.beginPath(); ctx.arc(x, y, rr, k + i * 1.7, k + i * 1.7 + 3.6); ctx.stroke(); }
    ctx.fillStyle = hs(h, s, 36); ctx.beginPath(); ctx.arc(x, y, r * 0.12, 0, TAU); ctx.fill();
  }
  function drawFlower(t, fx) {
    const T = T0();
    ctx.save(); ctx.translate(0.33, 0.1); ctx.rotate(-0.25); const sc = 1 + fx.beat * 0.08; ctx.scale(sc, sc);
    for (const [a, l] of [[-2.4, 0.2], [-0.4, 0.19], [1.0, 0.16], [2.6, 0.14]]) {
      ctx.save(); ctx.rotate(a + Math.sin(t * 2 + a) * 0.04);
      const lg = ctx.createLinearGradient(0, 0, l, 0); lg.addColorStop(0, 'hsl(120 40% 22%)'); lg.addColorStop(1, 'hsl(105 45% 42%)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -l * 0.35, l, 0); ctx.quadraticCurveTo(l * 0.5, l * 0.35, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.005; ctx.beginPath(); ctx.moveTo(0.02, 0); ctx.lineTo(l * 0.9, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(200,200,210,0.8)'; ctx.lineWidth = 0.004;
    const pearls = [[-0.16, -0.12], [-0.2, -0.04], [0.15, -0.14], [0.2, 0.06], [-0.1, 0.16]];
    for (const [px, py] of pearls) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(px * 0.5, py * 0.2, px, py); ctx.stroke(); }
    rose(-0.07, 0.03, 0.09, T.h1, T.s1, t, 0.4);
    rose(0.07, -0.04, 0.11, hueLerp(T.h1, 345, 0.5), T.s1, t, 1.3);
    rose(0.02, 0.11, 0.06, hueLerp(T.h1, 30, 0.3), T.s1 * 0.9, t, 2.2);
    pearls.forEach(([px, py], k) => {
      const pg = ctx.createRadialGradient(px - 0.008, py - 0.008, 0.002, px, py, 0.022); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#cfc7bd');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, 0.02, 0, TAU); ctx.fill();
      const b = clamp(fx.beat * 0.8 + fx.sparkle * 0.4 + (0.5 + 0.5 * Math.sin(t * 3 + k * 2)) * 0.4, 0, 1); if (b > 0.75) glint(px, py, 0.04 + b * 0.04, b);
    });
    ctx.restore();
  }

  /* ---------- presets ---------- */
  const presets = [
    { id: 'maltshop', name: 'Malt Shop', dark: false, hue: 340, tint: 42, accent: { h: 350, s: 72, l: 45 }, stops: [[350, 78], [165, 50], [40, 80]], effects: ['checker', 'jukebox', 'neon', 'notes'] },
    { id: 'sockhop', name: 'Sock Hop Sunset', dark: false, hue: 330, tint: 40, accent: { h: 330, s: 68, l: 46 }, stops: [[335, 72], [185, 60], [45, 85]], effects: ['checker', 'diner', 'neon', 'notes'] },
    { id: 'cherrycola', name: 'Cherry Cola', dark: false, hue: 180, tint: 34, accent: { h: 355, s: 72, l: 42 }, stops: [[355, 78], [178, 58], [44, 80]], effects: ['drivein', 'diner', 'notes'] },
    { id: 'drivein-night', name: 'Drive-In Night', dark: true, hue: 235, tint: 36, accent: { h: 330, s: 85, l: 66 }, stops: [[330, 85], [200, 70], [48, 88]], effects: ['drivein', 'diner', 'neon', 'notes'] },
    { id: 'jukeglow', name: 'Jukebox Glow', dark: true, hue: 20, tint: 34, accent: { h: 32, s: 90, l: 62 }, stops: [[20, 88], [330, 75], [185, 75]], effects: ['checker', 'jukebox', 'neon', 'notes'] },
    { id: 'starlight', name: 'Starlight Diner', dark: true, hue: 275, tint: 38, accent: { h: 175, s: 75, l: 58 }, stops: [[310, 85], [270, 60], [175, 80]], effects: ['checker', 'diner', 'jukebox', 'notes'] }
  ];

  return {
    id: 'oldies', name: 'Oldies', emoji: '🎙️',
    tagline: 'Oldies sing-along: neon diners, drive-in screens, a bubbling jukebox and sock-hop props.',
    fonts: { display: "'Pacifico', cursive", href: 'https://fonts.googleapis.com/css2?family=Pacifico&display=swap' },
    fx: [
      { id: 'diner', name: 'Chrome diner', on: false, fn: fxDiner },
      { id: 'drivein', name: 'Drive-in', on: false, fn: fxDrive },
      { id: 'checker', name: 'Checker floor', on: true, fn: fxChecker },
      { id: 'jukebox', name: 'Jukebox', on: true, fn: fxJuke },
      { id: 'neon', name: 'Neon sign', on: true, fn: fxNeon },
      { id: 'notes', name: 'Music notes', on: true, fn: fxNotes, overlay: true }
    ],
    order: ['checker', 'drivein', 'diner', 'neon', 'jukebox', 'notes'],
    backdrop,
    onTheme: () => { dirty = true; },
    onBeat,
    presets,
    defaultTheme: 'maltshop',
    pickPreset: (r) => {
      const darkish = (r.bright || 0) < 0.07 || (r.energy || 0) > 0.13;
      if (darkish) return (r.bpm || 0) > 125 ? 'jukeglow' : (r.bpm || 0) < 95 ? 'drivein-night' : 'starlight';
      return (r.bpm || 0) > 125 ? 'sockhop' : (r.bpm || 0) < 95 ? 'cherrycola' : 'maltshop';
    },
    palettes: {
      candy: ['Candy pastels', [[335, 70], [160, 50], [45, 75]]],
      cherry: ['Cherry & chrome', [[355, 80], [210, 18], [40, 60]]],
      neon: ['Neon nights', [[320, 90], [190, 85], [55, 90]]],
      sherbet: ['Sherbet', [[20, 85], [330, 70], [95, 55]]],
      bluesuede: ['Blue suede', [[215, 65], [195, 55], [350, 60]]]
    },
    acc: {
      'oldies-cateye': { name: 'Rhinestone cat-eye glasses', anchor: 'eyes', wMul: 1.12, mx: 0.5, my: 0.4, msize: 0.22, draw: drawCatEye },
      'oldies-bow': { name: 'Polka-dot scarf and bow', anchor: 'crown', wMul: 1.3, mx: 0.5, my: 0.26, msize: 0.27, draw: drawBow },
      'oldies-pompadour': { name: 'Slicked pompadour', anchor: 'top', wMul: 1.18, mx: 0.5, my: 0.28, msize: 0.25, draw: drawPompadour },
      'oldies-soda': { name: 'Soda-jerk paper hat', anchor: 'top', wMul: 1.25, mx: 0.5, my: 0.28, msize: 0.27, draw: drawSoda },
      'oldies-flower': { name: 'Sweetheart rose clip', anchor: 'crown', wMul: 1.3, mx: 0.5, my: 0.26, msize: 0.27, draw: drawFlower }
    },
    fallback: ['oldies-cateye', 'oldies-bow', 'oldies-pompadour', 'oldies-soda', 'oldies-flower'],
    match: [
      [/\b(rock|roll|hound|jailhouse|suede|elvis|johnny|tutti|shout|great balls|be-bop|bop)/i, 'oldies-pompadour'],
      [/\b(twist|sock|hop|dance|shake|stroll|locomotion|limbo|jive|bandstand)/i, 'oldies-bow'],
      [/\b(love|heart|kiss|darling|sweetheart|rose|flower|angel|dream|earth angel|stand by)/i, 'oldies-flower'],
      [/\b(girl|baby|doll|pretty|lollipop|sea|beach|surf|summer|sun|wave|island)/i, 'oldies-cateye'],
      [/\b(soda|malt|shop|diner|candy|sugar|cherry|pie|ice cream|jukebox|chantilly|cola)/i, 'oldies-soda']
    ],
    extras: { light: ['mint poodle-skirt scarf', 'pink heart-shaped sunglasses', 'white sailor cap'], dark: ['glowing neon pompadour', 'sequined prom tiara', 'rhinestone microphone pin'] },
    lib: [
      ["VMNKlr_MCdM","Stand By Me","Ben E. King","Stand_By_Me_4k_Remaster_Official_Music_Video_Ben_E._King","hit"],
      ["eepLY8J4E6c","My Girl","The Temptations","The_Temptations_-_My_Girl","hit"],
      ["vGJTaP6anOU","Can't Help Falling in Love","Elvis Presley","Elvis_Presley_-_Can_t_Help_Falling_In_Love_Official_Audio","hit"],
      ["-CCgDvUM4TM","The Twist","Chubby Checker","Chubby_Checker_-_The_Twist","hit"],
      ["dmcNbsLCpBQ","Wouldn't It Be Nice","The Beach Boys","Wouldn_t_It_Be_Nice_Remastered_1999","hit"],
      ["jSPpbOGnFgk","Be My Baby","The Ronettes","The_Ronettes_-_Be_My_Baby_Official_Audio","hit"],
      ["DYwQy_9JPtQ","Can't Take My Eyes Off You","Frankie Valli","Can_t_Take_My_Eyes_off_You","hit"],
      ["Y-9Y4CCIWnM","Johnny B. Goode","Chuck Berry","Johnny_Be_Goode","hit"],
      ["Zpni8tmIzaM","Peggy Sue","Buddy Holly","Peggy_Sue","hit"],
      ["le_P2AtA_EQ","Stop! In the Name of Love","The Supremes","The_Supremes_-_Stop_In_The_Name_Of_Love_Official_Music_Video","hit"],
      ["M4p9qXIWN2Q","Dancing in the Street","Martha and the Vandellas","Martha_Reeves_The_Vandellas_-_Dancing_In_The_Street_Official_Music_Video","hit"],
      ["BycLmWI97Nc","La Bamba","Ritchie Valens","La_Bamba_Single_Version","hit"],
      ["ABfQuZqq8wg","Ain't No Mountain High Enough","Marvin Gaye & Tammi Terrell","Ain_t_No_Mountain_High_Enough","hit"],
      ["veRHPL9xFpY","Runaway","Del Shannon","Runaway","hit"]
    ],
    media: 'media/oldies/'
  };
});
