// A trumpet-ish voice in plain Web Audio: two slightly detuned sawtooth waves (the buzz of the lips) through a
// low-pass filter that opens up as you blow harder and on each new note (the brassy "blat"), with a little vibrato.
// Browser-only; create it from a click (Chrome only plays sound after one).
//
//   const horn = createTrumpet();
//   horn.play(466.16);   // start or glide to a frequency, in Hz
//   horn.stop();          // breathe in
//   horn.setVolume(0.8);  // 0–1

export function createTrumpet({ glide = 0.035 } = {}) {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.8;
  const comp = ctx.createDynamicsCompressor();
  out.connect(comp).connect(ctx.destination);

  const amp = ctx.createGain();
  amp.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 4;
  filter.frequency.value = 800;
  filter.connect(amp).connect(out);

  const oscs = [-6, 6].map((detune) => {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.detune.value = detune;
    o.frequency.value = 233;
    o.connect(filter);
    o.start();
    return o;
  });

  // Vibrato: a slow wobble in pitch, in cents.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.2;
  const depth = ctx.createGain();
  depth.gain.value = 9;
  lfo.connect(depth);
  oscs.forEach((o) => depth.connect(o.detune));
  lfo.start();

  let sounding = false;
  let current = 0;

  const play = (hz, { force = 0.8 } = {}) => {
    const t = ctx.currentTime;
    const newNote = !sounding || Math.abs(12 * Math.log2(hz / (current || hz))) > 0.5;
    oscs.forEach((o) => { o.frequency.cancelScheduledValues(t); o.frequency.setTargetAtTime(hz, t, sounding ? glide : 0.005); });
    const bright = Math.min(12000, hz * (3 + force * 5));
    filter.frequency.cancelScheduledValues(t);
    if (newNote) { // the attack: the filter flares open, then settles
      filter.frequency.setValueAtTime(Math.max(filter.frequency.value, hz * 2), t);
      filter.frequency.linearRampToValueAtTime(bright * 1.6, t + 0.04);
      filter.frequency.setTargetAtTime(bright, t + 0.04, 0.08);
    } else filter.frequency.setTargetAtTime(bright, t, 0.05);
    if (!sounding) { amp.gain.cancelScheduledValues(t); amp.gain.setValueAtTime(amp.gain.value, t); amp.gain.linearRampToValueAtTime(0.32, t + 0.03); }
    sounding = true;
    current = hz;
  };

  const stop = () => {
    if (!sounding) return;
    const t = ctx.currentTime;
    amp.gain.cancelScheduledValues(t);
    amp.gain.setValueAtTime(amp.gain.value, t);
    amp.gain.setTargetAtTime(0, t, 0.04);
    filter.frequency.setTargetAtTime(400, t, 0.05);
    sounding = false;
  };

  return {
    play, stop,
    resume: () => ctx.resume(),
    setVolume: (v) => out.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.05),
    get sounding() { return sounding; },
    close: () => { try { ctx.close(); } catch {} },
  };
}
