/**
 * Every sound is made here by calculation: filtered noise and simple tones. No recordings, no downloads, no licences.
 * Each one is worked out once as a short piece that repeats without a seam, so playing it costs almost nothing.
 */
const RATE = 32000, BLEND = 2;
/** Seconds before a sound repeats. Breathing needs a whole number of breaths: 4 in, 6 out. */
export const LENGTH = { rain: 20, wind: 24, forest: 26, stream: 18, ocean: 27, fire: 22, night: 24, drift: 32, breath: 20 };

/** The same numbers every time, so a sound never changes between visits and can be tested. */
function dice(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise(ctx, seconds, kind, random) {
  const buffer = ctx.createBuffer(2, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c); let slow = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = random() * 2 - 1;
      if (kind === 'brown') { slow = (slow + 0.02 * w) / 1.02; d[i] = slow * 3.5; } else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } else d[i] = w;
    }
  }
  return buffer;
}
/** Small building blocks on top of one audio context. */
function kitFor(ctx, seconds, random) {
  const out = ctx.destination;
  const chain = (...nodes) => { nodes.reduce((a, b) => { a.connect(b); return b; }).connect(out); };
  const filter = (type, hz, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f; };
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const bed = (kind) => { const s = ctx.createBufferSource(); s.buffer = noise(ctx, seconds, kind, random); s.start(); return s; };
  /** Moves a setting up and down smoothly around random heights. */
  const wander = (param, low, high, every) => { param.setValueAtTime(low + (high - low) * random(), 0); for (let t = every; t < seconds + every; t += every * (0.7 + random() * 0.6)) param.linearRampToValueAtTime(low + (high - low) * random(), t); };
  const pan = (range = 0.8) => { const p = ctx.createStereoPanner(); p.pan.value = (random() * 2 - 1) * range; return p; };
  /** One short tone that may slide to another pitch. */
  const tone = (at, { from, to = from, last, loud, type = 'sine', rise = 0.004, side = 0.8 }) => { const o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + last); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + last); o.start(at); o.stop(at + last + 0.01); chain(o, g, pan(side)); };
  return { chain, filter, gain, bed, wander, pan, tone };
}
const SCENES = {
  rain(ctx, k, s, r) { k.chain(k.bed('pink'), k.filter('highpass', 450), k.filter('lowpass', 7500), k.gain(0.5)); const g = k.gain(0.06); k.wander(g.gain, 0.03, 0.09, 3); k.chain(k.bed('white'), k.filter('highpass', 4500), g); for (let i = 0; i < s * 9; i++) { const f = 700 + r() * 2200; k.tone(r() * s, { from: f, to: f * 0.7, last: 0.02 + r() * 0.03, loud: 0.02 + r() * 0.06 }); } },
  wind(ctx, k) { for (const [low, high, loud] of [[180, 520, 0.9], [420, 1100, 0.35]]) { const f = k.filter('bandpass', low, 0.9), g = k.gain(0); k.wander(f.frequency, low, high, 3.5); k.wander(g.gain, loud * 0.25, loud, 3); k.chain(k.bed('pink'), f, g); } },
  forest(ctx, k, s, r) {
    const g = k.gain(0); k.wander(g.gain, 0.1, 0.22, 4); k.chain(k.bed('pink'), k.filter('bandpass', 900, 0.4), g);
    for (let at = 1; at < s - 2; at += 1.8 + r() * 3.2) { const base = 2300 + r() * 2000, n = 2 + Math.floor(r() * 4), gap = 0.12 + r() * 0.12, up = r() > 0.5, loud = 0.012 + r() * 0.03; for (let i = 0; i < n; i++) k.tone(at + i * gap, { from: base * (up ? 1 : 1.25), to: base * (up ? 1.25 : 1), last: 0.09, loud, rise: 0.02 }); }
  },
  stream(ctx, k, s, r) { const f = k.filter('bandpass', 900, 0.5); k.wander(f.frequency, 700, 1300, 1.2); k.chain(k.bed('pink'), f, k.gain(0.55)); k.chain(k.bed('brown'), k.filter('lowpass', 350), k.gain(0.25)); for (let i = 0; i < s * 14; i++) { const p = 350 + r() * 700; k.tone(r() * s, { from: p, to: p * (1.3 + r() * 0.6), last: 0.04 + r() * 0.07, loud: 0.02 + r() * 0.05, rise: 0.01 }); } },
  ocean(ctx, k, s, r) {
    k.chain(k.bed('brown'), k.filter('lowpass', 260), k.gain(0.5));
    for (const [shift, loud] of [[0, 0.7], [4.3, 0.4]]) { const g = k.gain(0.04), f = k.filter('lowpass', 500); for (let at = shift; at < s; at += 9) { const top = loud * (0.8 + r() * 0.3); g.gain.setValueAtTime(0.04, at); g.gain.linearRampToValueAtTime(top, at + 3.2); g.gain.linearRampToValueAtTime(0.04, at + 8.4); f.frequency.setValueAtTime(450, at); f.frequency.linearRampToValueAtTime(2600, at + 3.4); f.frequency.linearRampToValueAtTime(450, at + 8.4); } k.chain(k.bed('pink'), f, g); }
  },
  fire(ctx, k, s, r) {
    const g = k.gain(0); k.wander(g.gain, 0.45, 0.8, 1.1); k.chain(k.bed('brown'), k.filter('lowpass', 420), g);
    const white = noise(ctx, 1, 'white', r);
    for (let at = 0.2; at < s; at += r() < 0.3 ? 0.02 + r() * 0.05 : 0.1 + r() * 0.5) { const b = ctx.createBufferSource(), e = k.gain(0), last = 0.004 + r() * 0.02; b.buffer = white; e.gain.setValueAtTime(0.06 + r() * r() * 0.35, at); e.gain.exponentialRampToValueAtTime(0.0001, at + last); b.start(at, r() * 0.9, last + 0.01); k.chain(b, k.filter('bandpass', 1500 + r() * 3000, 0.8), e, k.pan(0.5)); }
  },
  night(ctx, k, s, r) { const g = k.gain(0); k.wander(g.gain, 0.12, 0.22, 4); k.chain(k.bed('pink'), k.filter('lowpass', 600), g); for (const [hz, every, loud] of [[4300, 0.95, 0.02], [4750, 1.35, 0.012], [3900, 1.7, 0.01]]) for (let at = r(); at < s; at += every * (0.95 + r() * 0.1)) for (let i = 0; i < 3; i++) k.tone(at + i * 0.055, { from: hz, last: 0.045, loud, rise: 0.012, side: 0.9 }); },
  drift(ctx, k, s) { [[110, 164.81, 220, 277.18, 329.63], [92.5, 138.59, 220, 277.18, 369.99], [73.42, 146.83, 220, 293.66, 369.99], [82.41, 123.47, 207.65, 246.94, 329.63]].forEach((chord, n) => { const at = n * 8; for (const from of [at, at + s]) chord.forEach((hz, i) => { if (from >= s + BLEND) return; const g = k.gain(0), o = ctx.createOscillator(), end = from + 10; o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = hz * (1 + (i % 2 ? 0.0012 : -0.0012)); g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(0.09 / (1 + i * 0.35), from + 4); g.gain.linearRampToValueAtTime(0, end); o.start(from); o.stop(end); k.chain(o, k.filter('lowpass', 900), g, k.pan(0.5)); }); }); },
  breath(ctx, k, s) { const g = k.gain(0.01), f = k.filter('bandpass', 500, 0.8); for (let at = 0; at < s; at += 10) { g.gain.setValueAtTime(0.01, at); g.gain.linearRampToValueAtTime(0.7, at + 3.4); g.gain.linearRampToValueAtTime(0.03, at + 4); g.gain.linearRampToValueAtTime(0.5, at + 5.5); g.gain.linearRampToValueAtTime(0.01, at + 10); f.frequency.setValueAtTime(420, at); f.frequency.linearRampToValueAtTime(950, at + 4); f.frequency.linearRampToValueAtTime(330, at + 10); } k.chain(k.bed('pink'), f, g); },
};
export const SOUND_IDS = Object.keys(SCENES);

/** Works out one sound: blends its end into its start, then sets the loudness so all sounds match and none can distort. */
export async function render(id) {
  const seconds = LENGTH[id], blend = id === 'breath' ? 0.01 : BLEND, ctx = new OfflineAudioContext(2, Math.ceil((seconds + blend) * RATE), RATE), random = dice(SOUND_IDS.indexOf(id) * 7919 + 17);
  SCENES[id](ctx, kitFor(ctx, seconds + blend, random), seconds + (id === 'drift' ? 0 : blend), random);
  const raw = await ctx.startRendering(), size = seconds * RATE, extra = raw.length - size, loop = ctx.createBuffer(2, size, RATE);
  let sum = 0, peak = 0;
  for (let c = 0; c < 2; c++) { const from = raw.getChannelData(c), to = loop.getChannelData(c); for (let i = 0; i < size; i++) { const t = i / extra, v = i < extra ? from[i] * Math.sin(t * Math.PI / 2) + from[size + i] * Math.cos(t * Math.PI / 2) : from[i]; to[i] = v; sum += v * v; peak = Math.max(peak, Math.abs(v)); } }
  const scale = Math.min(0.09 / Math.sqrt(sum / (2 * size)), 0.85 / peak);
  for (let c = 0; c < 2; c++) { const d = loop.getChannelData(c); for (let i = 0; i < size; i++) d[i] *= scale; }
  return loop;
}

/** The player. Nothing plays until play() is called from a tap, and only one sound plays at a time. */
export function createAmbient({ onChange = () => {}, volume = 50 } = {}) {
  let ctx = null, level = null, current = null, ready = null, turn = 0, loud = volume;
  const target = () => (loud / 100) ** 1.6;
  const fade = (node, to, s) => { const t = ctx.currentTime; node.gain.cancelScheduledValues(t); node.gain.setValueAtTime(node.gain.value, t); node.gain.linearRampToValueAtTime(to, t + s); };
  function silence() { if (!current) return; const { source, gain } = current; fade(gain, 0, 0.8); source.stop(ctx.currentTime + 0.9); current = null; }
  return {
    get playing() { return current?.id ?? null; }, get loading() { return ready !== null; },
    setVolume(v) { loud = v; if (level) fade(level, target(), 0.15); },
    /** False when this device can't make sound. */
    async play(id) {
      if (!SOUND_IDS.includes(id)) return false;
      const mine = ++turn;
      try {
        ctx ??= new AudioContext(); if (!level) { level = ctx.createGain(); level.gain.value = target(); level.connect(ctx.destination); }
        ctx.resume(); ready = id; onChange();
        const buffer = await render(id);
        if (mine !== turn) return true;
        silence();
        const source = ctx.createBufferSource(), gain = ctx.createGain(); source.buffer = buffer; source.loop = true; gain.gain.value = 0; source.connect(gain).connect(level); source.start(); fade(gain, 1, 1.5);
        current = { id, source, gain }; ready = null; onChange(); return true;
      } catch (error) { if (mine === turn) { ready = null; onChange(); } console.warn('No sound on this device.', error.name); return false; }
    },
    stop() { turn++; ready = null; silence(); onChange(); },
  };
}
