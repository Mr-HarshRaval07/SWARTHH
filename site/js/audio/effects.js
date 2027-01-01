/**
 * Small sounds for the RESET games. Each one is calculated on this device when it is needed: short tones and filtered noise,
 * no recordings. Nothing sounds until the user turns sound on.
 */
const any = (a, b) => a + Math.random() * (b - a);
/** Ten notes that fit together in any order, so nothing played on the chimes can sound wrong. */
export const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
function hiss(ctx) { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
/** Building blocks: a tone that may slide, and a puff of noise. */
export function blocks(ctx, out) {
  const noise = hiss(ctx), end = (g, at, loud, rise, last) => { g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(loud, at + rise); g.gain.exponentialRampToValueAtTime(0.0001, at + last); };
  return {
    noise,
    tone(at, { from, to = from, last, loud, rise = 0.004, type = 'sine' }) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + last); end(g, at, loud, rise, last); o.connect(g).connect(out); o.start(at); o.stop(at + last + 0.02); },
    puff(at, { hz, last, loud, rise = 0.002, q = 0.8, type = 'bandpass' }) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = hz; f.Q.value = q; end(g, at, loud, rise, last); s.connect(f).connect(g).connect(out); s.start(at, any(0, 0.5), last + 0.02); },
  };
}
const bell = (k, at, hz, loud, last) => [[1, 1, 1], [2.76, 0.28, 0.55], [5.4, 0.1, 0.28]].forEach(([times, part, long]) => k.tone(at, { from: hz * times, last: last * long, loud: loud * part, rise: 0.006 }));
const drip = (k, at, loud = 0.16) => { const f = any(650, 1150); k.tone(at, { from: f, to: f * 1.7, last: any(0.05, 0.1), loud, rise: 0.008 }); };
/** Every sound takes the blocks, a start time and sometimes a value. None lasts longer than four seconds. */
export const EFFECTS = {
  /** size: 0 for a tiny bubble, 1 for a big one. Big ones sound lower. */
  bubble(k, at, size = 0.5) { const f = any(0.92, 1.08) * (980 - size * 560); k.tone(at, { from: f, to: f * 2, last: 0.07, loud: 0.28 }); k.puff(at, { hz: 2600, last: 0.03, loud: 0.1 }); },
  wrap(k, at) { const f = any(150, 230); k.puff(at, { hz: any(900, 1700), last: any(0.03, 0.055), loud: 0.5, q: 1.1 }); k.tone(at, { from: f, to: f * 0.5, last: 0.06, loud: 0.4, type: 'triangle' }); },
  sheet(k, at) { k.puff(at, { hz: 1500, last: 0.5, loud: 0.1, rise: 0.2, q: 0.5 }); },
  stone(k, at) { const f = any(170, 230); k.tone(at, { from: f, to: f * 0.7, last: 0.11, loud: 0.34, type: 'triangle' }); k.puff(at, { hz: 700, last: 0.05, loud: 0.16 }); },
  smooth(k, at) { k.puff(at, { hz: 1400, last: 0.9, loud: 0.16, rise: 0.35, q: 0.5 }); },
  drip(k, at) { drip(k, at); },
  light(k, at) { drip(k, at, 0.08); bell(k, at + 0.03, NOTES[Math.floor(any(3, 8))], 0.14, 2.2); },
  jar(k, at) { const f = any(1050, 1400); bell(k, at, f, 0.14, 0.5); k.puff(at, { hz: 3000, last: 0.02, loud: 0.08 }); },
  sway(k, at) { k.tone(at, { from: 210, to: 180, last: 0.16, loud: 0.14, rise: 0.02 }); },
  water(k, at) { for (let i = 0; i < 7; i++) drip(k, at + i * any(0.06, 0.1), 0.1); },
  sun(k, at) { [0, 2, 4].forEach((n, i) => bell(k, at + i * 0.14, NOTES[n + 3], 0.1, 1.6)); },
  wind(k, at) { k.puff(at, { hz: 520, last: 2, loud: 0.3, rise: 0.7, q: 0.7 }); },
  night(k, at) { bell(k, at, NOTES[2], 0.12, 2); bell(k, at + 0.25, NOTES[0], 0.12, 2.4); },
  flower(k, at) { bell(k, at, NOTES[Math.floor(any(5, 10))], 0.12, 1.2); },
  bird(k, at) { const f = any(2300, 3100); for (let i = 0; i < 3; i++) k.tone(at + i * 0.13, { from: f, to: f * 1.25, last: 0.09, loud: 0.07, rise: 0.02 }); },
  glow(k, at) { bell(k, at, NOTES[Math.floor(any(5, 9))], 0.07, 2.4); },
  chime(k, at, note = 0) { bell(k, at, NOTES[note] ?? NOTES[0], 0.26, 3.6); },
  boat(k, at) { drip(k, at, 0.14); drip(k, at + 0.12, 0.1); drip(k, at + 0.3, 0.07); bell(k, at + 0.5, NOTES[3], 0.12, 3); },
  away(k, at) { bell(k, at, NOTES[0], 0.08, 3.4); bell(k, at + 0.4, NOTES[3], 0.06, 3.4); },
};
/** Sounds that last as long as a finger moves. */
const BRUSH = { sand: { hz: 1900, q: 0.5, loud: 0.2 }, glass: { hz: 2900, q: 1.4, loud: 0.07 } };
export function createFx({ volume = () => 50, onPlay = () => {} } = {}) {
  let ctx = null, out = null, k = null, on = false, brushing = null; const last = {};
  function ready() {
    if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); const even = ctx.createDynamicsCompressor(); out.connect(even).connect(ctx.destination); k = blocks(ctx, out); }
    if (ctx.state === 'suspended') ctx.resume();
    out.gain.value = volume() / 100;
  }
  const safely = (run) => { if (!on) return; try { ready(); run(); } catch (error) { on = false; console.warn('No sound on this device.', error.name); } };
  function hush() { if (brushing) { brushing.source.stop(ctx.currentTime + 0.2); brushing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04); brushing = null; } }
  return {
    get on() { return on; }, set(value) { on = value; if (!on) hush(); },
    play(name, value) { safely(() => { const t = ctx.currentTime; if (t - (last[name] ?? -1) < 0.03) return; last[name] = t; EFFECTS[name](k, t + 0.005, value); onPlay(name); }); },
    /** Call it on every movement. It fades away by itself as soon as the movement stops. */
    brush(kind, speed) {
      safely(() => {
        const b = BRUSH[kind], t = ctx.currentTime;
        if (brushing?.kind !== kind) { hush(); const source = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gain = ctx.createGain(); source.buffer = k.noise; source.loop = true; f.type = 'bandpass'; f.frequency.value = b.hz; f.Q.value = b.q; gain.gain.value = 0; source.connect(f).connect(gain).connect(out); source.start(); brushing = { kind, source, f, gain }; onPlay(kind); }
        const { gain, f } = brushing, much = Math.min(1, 0.25 + speed / 40);
        gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(b.loud * much, t, 0.03); gain.gain.setTargetAtTime(0, t + 0.11, 0.05); f.frequency.setTargetAtTime(b.hz * (0.8 + much * 0.4), t, 0.05);
      });
    },
    /** How loud the brush is right now, so a test can hear it stop. */
    get brushLevel() { return brushing?.gain.gain.value ?? 0; },
    stop() { hush(); on = false; },
  };
}
