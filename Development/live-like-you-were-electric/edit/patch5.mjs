// Turns render5.mjs (a copy of render3.mjs) into v5: effects, TV walls, a rebuilt second half and a VHS rewind.
import { readFileSync, writeFileSync } from "node:fs";
let s = readFileSync("render5.mjs", "utf8");
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 80)); s = s.replace(a, b); };

// Colour screens for the finale.
rep("g.push(`[${1 + i}:v]scale=${sc.w}:-2,hue=s=0,format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate",
  "g.push(`[${1 + i}:v]scale=${sc.w}:-2,${sc.color ? \"eq=saturation=1.15:contrast=1.04,\" : \"hue=s=0,\"}format=rgba,pad=iw+18:ih+18:9:9:color=0xEDEDED,rotate");

// Effects and the TV wall, before the screen sources.
rep("// ---------- floating-screen sources ----------", `// ---------- effects, added to a shot's picture ----------
// Beat effects are placed in song time so they land on the music (Oasis beats every 60/125.5 s from 101.368).
const BEAT = 60 / 125.5, ph = (s, step) => f3((((s - 101.368) % step) + step * 100) % step);
const fx = (make, opts) => (d, s) => {
  const b = make(d, s), parts = [];
  if (opts.punch) parts.push(\`zoompan=z='1+\${opts.punch}*exp(-mod(it+\${ph(s, BEAT)},\${f3(BEAT)})/0.11)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=\${FPS}\`);
  if (opts.push) parts.push(\`zoompan=z='1+\${opts.push}*it/\${f3(d)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=\${FPS}\`);
  if (opts.hits) { const step = barO * opts.hits; parts.push(\`eq=brightness='0.30*exp(-mod(t+\${ph(s, step)},\${f3(step)})/0.07)':eval=frame\`, \`rgbashift=rh=-16:bh=16:gv=5:enable='lt(mod(t+\${ph(s, step)},\${f3(step)}),0.12)'\`); }
  if (opts.strobe) parts.push(\`eq=brightness='\${opts.strobe}*exp(-mod(t+\${ph(s, BEAT)},\${f3(BEAT)})/0.05)':eval=frame\`);
  if (opts.warm) parts.push("colorbalance=rs=0.04:gs=0.01:bs=-0.04:rm=0.03:bm=-0.03");
  if (opts.grain) parts.push(\`noise=alls=\${opts.grain}:allf=t\`);
  if (opts.dip) parts.push(\`fade=in:st=0:d=\${opts.dip}:color=white\`);
  let tail = parts.join(",");
  if (opts.glow) tail += \`\${tail ? "," : ""}split[gA][gB];[gB]gblur=sigma=22,eq=brightness=0.04[gC];[gA][gC]blend=all_mode=screen:all_opacity=\${opts.glow}\`;
  b.g = b.g.replace(/\\[v\\]$/, \`[fx0];[fx0]\${tail || "null"}[v]\`);
  return b;
};
// A wall of TVs, like the TV grid in the Oasis lyric video: the screens switch on one at a time.
// Tile: [source, start, look, lipSynced, mirrored]; lip-synced tiles follow the song like the lightning chorus.
const tv = (tiles, o = {}) => (d, s) => {
  const ins = ["-f", "lavfi", "-t", f3(d + 0.5), "-i", \`color=c=0x0b1020:s=1920x1080:r=\${FPS},vignette=angle=PI/3\`], g = [];
  const W = 600, H = 338, gx = [30, 660, 1290], gy = [22, 371, 720];
  tiles.forEach(([src, at, look = "wide", sync, mirror], i) => {
    ins.push("-ss", f3(sync ? s + SYNC.bO : at), "-t", f3(d + 0.5), "-i", B);
    const on = f3(Math.min(d - 0.3, (o.stagger ?? BEAT) * i));
    g.push(\`[\${i + 1}:v]\${LOOK[look]},\${mirror ? "hflip," : ""}scale=\${W}:\${H},setsar=1,fps=\${FPS},eq=saturation=1.25:contrast=1.08,format=rgba,pad=\${W + 16}:\${H + 16}:8:8:color=0x1c1f26,fade=in:st=\${on}:d=0.06:alpha=1[t\${i}]\`);
  });
  let last = "[0:v]"; tiles.forEach((_, i) => { g.push(\`\${last}[t\${i}]overlay=x=\${gx[i % 3] - 8}:y=\${gy[Math.floor(i / 3)] - 8}[w\${i}]\`); last = \`[w\${i}]\`; });
  g.push(\`\${last}null[v]\`);
  return { ins, g: g.join(";") };
};

// ---------- floating-screen sources ----------`);

// The second half, rebuilt.
const a = s.indexOf("  // 5 · She's Electric"), b = s.indexOf("    [247.5, 257.5, null]]],\n];");
if (a < 0 || b < 0) throw new Error("shot blocks not found");
const LIP = (look, mirror) => ["B", 0, look, true, mirror];
s = s.slice(0, a) + `  // 5 · She's Electric: verse 2 scrapbook, a TV wall of adventures, the fish, a strobing build, then chorus 2 as the climax
  [4, [[o(14), o(22), flip(PAGES, barO)],
    [o(22), o(26), fx(tv([["B", 288], ["B", 470], ["B", 1406], ["B", 1782], ["B", 1891, "cliff"], ["B", 2876], ["B", 536], ["B", 2995], ["B", 1641]]), { push: 0.05 })],
    [o(26), o(28), fx(fish(139.4, { flash: true }), { punch: 0.035 })],
    [o(28), o(30), fx(prog(1891, "cliff"), { punch: 0.035 })],
    [o(30), o(32), fx(prog(2970, "wide"), { punch: 0.05, strobe: 0.22 })],
    [o(32), o(34), fx(progSync("wide", { flash: true }), { punch: 0.03, hits: 1 })],
    [o(34), o(36), fx(progSync("med"), { punch: 0.03 })],
    [o(36), o(38), fx(progSync("close"), { punch: 0.03, hits: 2 })],
    [o(38), o(40), tv(${JSON.stringify(Array.from({ length: 9 }, (_, i) => LIP(["wide", "med", "close"][i % 3], i % 2)))}, { stagger: barO / 4 })],
    [o(40), o(42), fx(progSync("close"), { punch: 0.03 })],
    [o(42), o(44), fx(progSync("wide", { flash: true }), { punch: 0.04, hits: 1 })],
    [o(44), o(46), fx(progSync("med"), { punch: 0.04, hits: 1 })],
    [o(46), o(48), fx(tv(${JSON.stringify([LIP("wide", 0), ["B", 1406], LIP("close", 1), ["B", 288], LIP("med", 0), ["B", 2995], LIP("close", 0), ["B", 470], LIP("wide", 1)])}, { stagger: 0 }), { strobe: 0.18 })],
    [o(48), o(50), fx(progSync("close"), { punch: 0.04, hits: 1 })],
    [o(50), o(52), fx(progSync("wide"), { punch: 0.03 })]]],
  // 6 · Live Like You Were Dying: the finale in long, slow takes like the official video; colour comes back at the end
  [5, [[187.542, CH3.sky, fx(room("cM2", { screens: [{ src: "gfx2/freeze4.png", still: true, x: 120, y: 210, w: 640, rot: 3, dx: 3, dy: -1 }, R("kid_swings", { at: 2 })] }), { push: 0.06, glow: 0.25, grain: 6 })],
    [CH3.sky, CH3.rocky, fx(prog(305.0, "wide"), { dip: 0.35, glow: 0.2, warm: true })],
    [CH3.rocky, CH3.bull, fx(prog(470.0, "wide"), { glow: 0.2, warm: true })],
    [CH3.bull, 208.0, fx(prog(1410.5, "wide"), { glow: 0.2, warm: true })],
    [208.0, 220.542, fx(room("cM2", { screens: [L("kid_rink2", { at: 1 }), R("kid_slide2", { at: 4 }), Lo("kid_spring2", { at: 7 })] }), { push: 0.08, glow: 0.25, grain: 6, dip: 0.6 })],
    [220.542, 232.542, fx(med("cM2", true), { push: 0.07, glow: 0.25, grain: 6, dip: 0.5 })],
    [232.542, 247.5, fx(room("cM2", { screens: [
      L("kid_trumpet", { color: true, at: 0.6 }), R("kid_rocks", { color: true, at: 2.4 }), Lo("kid_swings2", { color: true, at: 4.2 }),
      UL("kid_rink", { color: true, at: 6.0 }), S("kid_spring", { color: true, x: 40, y: 30, w: 300, rot: -6, dx: 3, dy: 2, at: 7.8 }), S("kid_slide", { color: true, x: 1560, y: 430, w: 320, rot: 5, dx: -3, dy: -2, at: 9.6 })] }), { push: 0.1, glow: 0.3, grain: 5, dip: 0.5, warm: true })],
` + s.slice(b);

// Rewind audio for the mix out of the last Oasis block: the song plays backwards, speeding up.
rep("  blocks.forEach((b, i) => {\n    const x = src[b.song];", `  const mixRewind = (x, from, at) => { const n = Math.round(MIX * SR), w = Math.round(at * SR); let pos = from * SR; for (let i = 0; i < n; i++) { const p = i / n, rate = 1 + 2.5 * p; pos -= rate; const j = Math.floor(pos), f = pos - j, g = Math.cos(p * Math.PI / 2) * 0.9; for (let c = 0; c < 2; c++) out[(w + i) * 2 + c] += (x[j * 2 + c] * (1 - f) + x[(j + 1) * 2 + c] * f) * g; } };
  blocks.forEach((b, i) => {
    const x = src[b.song];`);
rep("if (b.mixT !== undefined) { mixOut(x, b.jumpTo ? b.jumpEnd : b.to, b.mixT);", "if (b.mixT !== undefined) { (i === 4 ? mixRewind : mixOut)(x, b.jumpTo ? b.jumpEnd : b.to, b.mixT);");

// Rewind picture: the last moments of the chorus run backwards as worn VHS, then dissolve into the white room.
rep("  ff([\"-i\", name(a, \"x\"), \"-i\", name(b, \"x\"), \"-filter_complex\", `[0:v]trim=start_frame=${na - m},setpts=PTS-STARTPTS[a];",
  "  const A = bi === 4 ? `[0:v]trim=start_frame=${na - m - 90}:end_frame=${na - m},setpts=PTS-STARTPTS,reverse,setpts=PTS/1.25,fps=${FPS},noise=alls=28:allf=t,rgbashift=rh=-10:bh=10,eq=saturation=0.55:contrast=1.15,crop=1888:1062:'16+8*sin(n*1.7)':'9+6*sin(n*2.3)',scale=1920:1080,trim=end_frame=${m},setpts=PTS-STARTPTS[a];` : `[0:v]trim=start_frame=${na - m},setpts=PTS-STARTPTS[a];`;\n  const X = bi === 4 ? `xfade=transition=fade:duration=1.2:offset=${f3(MIX - 1.2)}` : `xfade=transition=fade:duration=${f3(MIX)}:offset=0`;\n  ff([\"-i\", name(a, \"x\"), \"-i\", name(b, \"x\"), \"-filter_complex\", `${A}");
rep("[a][b]xfade=transition=fade:duration=${f3(MIX)}:offset=0,trim=end_frame=${m}[v]", "[a][b]${X},trim=end_frame=${m}[v]");

s = s.replace(/live_like_you_were_electric_v4/g, "live_like_you_were_electric_v5").replace(/master3\./g, "master5.").replace(/segs3\.json/g, "segs5.json");
writeFileSync("render5.mjs", s);
console.log("patched");
