import { lifeOf } from '../domain/life.js';
import { stepsFor, view } from '../domain/session.js';
import { elapsed, isRunning } from '../domain/clock.js';
import { SOUNDS } from '../storage/schema.js';
import { goodToKnow } from './learn.js';
import { $, ICON, button, chips, esc } from './common.js';
import { bigClock, clockText, minutesText } from './timer.js';

/** One short thought to begin with, and whether the breathing guide starts switched on. */
export const KINDS = {
  calm: { name: 'Calm the mind', line: "Thoughts will come and go. You don't have to follow them.", breath: true }, stress: { name: 'Everyday stress', line: 'Let your shoulders drop. For these minutes, nothing else needs you.', breath: true },
  focus: { name: 'Focus and concentration', line: 'Choose one thing, such as your breath. When you drift away, come back without a fuss.', breath: false }, study: { name: 'Before studying', line: 'Think of the one topic you will begin with. Then let it wait until the time is up.', breath: false },
  sleep: { name: 'Before sleeping', line: 'The day is done. Let your body feel heavy where it touches the bed.', breath: true }, morning: { name: 'Morning reset', line: 'Notice the light, the air, and one thing you look forward to.', breath: false },
  ground: { name: 'Emotional grounding', line: 'Feel your feet on the floor. Name what you feel, and let it be there.', breath: false }, breath: { name: 'Mindful breathing', line: 'Follow the circle, or breathe at your own pace.', breath: true }, quiet: { name: 'Quiet meditation', line: 'No guidance. Just sit.', breath: false },
};
const MINUTES = [1, 3, 5, 10, 15, 20, 30], CYCLE = 10_000;
const breathing = (ms) => (ms % CYCLE < 4000 ? 'Breathe in' : 'Breathe out slowly');

/** Choosing, playing and turning down a sound. Used wherever sound makes sense, and always off to begin with. */
export function soundBox(settings, ambient) {
  const on = ambient.playing, chosen = on ?? settings.sound ?? 'rain';
  return `<div class="stack tight soundbox"><div class="row"><label class="field grow"><span>Sound</span><select data-sound-pick data-k="soundpick">${Object.entries(SOUNDS).map(([id, name]) => `<option value="${id}" ${id === chosen ? 'selected' : ''}>${name}</option>`).join('')}</select></label>${button(ambient.loading ? 'Getting ready…' : on ? 'Stop sound' : 'Play', on ? 'soundStop' : 'soundPlay', { key: 'soundplay', attrs: ambient.loading ? 'disabled' : '' })}</div>
    <label class="field"><span>Volume</span><input type="range" min="0" max="100" step="5" value="${settings.volume}" data-setting="volume" data-k="volume" id="volume"></label></div>`;
}
export function meditateScreen({ state, now, ambient, meditation }) {
  const { session, settings } = state, mine = session?.kind === 'meditation' ? session : null;
  if (mine) {
    const v = view(mine, now), kind = KINDS[mine.calm?.kind] ?? KINDS.quiet, place = state.life.find((x) => x.id === mine.calm?.place)?.text, on = isRunning(mine), ms = elapsed(mine, now);
    if (v.done) return `<section class="card stack full sitting" id="session"><p class="eyebrow">${ICON.sit} ${esc(mine.title)}</p><h1>Your time is up</h1><p>${minutesText(Math.round(mine.steps[0].ms / 60_000))}. Take a breath before you get up. There is nothing you should be feeling now.</p><div class="row wrap start">${button('Keep a record', 'sessionFinish', { cls: 'accent' })}${button('Just finish', 'sessionDrop')}</div></section>`;
    return `<section class="card stack full sitting" id="session"><p class="eyebrow">${ICON.sit} ${esc(mine.title)}${on ? '' : ' · paused'}</p>
      ${mine.calm?.breath ? `<div class="orb ${on ? '' : 'held'}" style="animation-delay:-${ms % CYCLE}ms" aria-hidden="true"></div><p class="step" data-breath>${on ? breathing(ms) : 'Paused'}</p>` : `<p class="step">${kind.line}</p>`}${place ? `<p>Picture this place: <strong>${esc(place)}</strong></p>` : ''}
      <p class="clock num" data-session-clock role="timer" aria-label="Time left">${bigClock(mine, now)}</p><p class="muted small num"><span data-session-total>${clockText(ms)}</span> so far. Stopping early is fine.</p>
      <div class="row wrap start">${on ? button('Pause', 'sessionPause', { key: 'sp' }) : button('Resume', 'sessionResume', { cls: 'accent', key: 'sp' })}${button('End now', 'sessionFinish')}${button('Leave without a record', 'sessionDrop', { cls: 'link' })}</div></section><section class="card full">${soundBox(settings, ambient)}</section>`;
  }
  const picked = KINDS[meditation.kind], places = lifeOf(state, 'place'), usual = MINUTES.includes(settings.meditation);
  return `<header class="full"><h1>Meditate</h1><p class="muted">Sit, stand or lie down, whatever is comfortable. You can stop at any time.</p></header>
    ${session ? `<p class="card alert full">“${esc(session.title)}” is still open in the <a href="#timer">timer</a>. Finish it first.</p>` : ''}
    <section class="card stack full"><fieldset data-calm="kind"><legend>What is it for?</legend>${chips('calm-kind', Object.fromEntries(Object.entries(KINDS).map(([id, k]) => [id, k.name])), meditation.kind)}</fieldset><p>${picked.line}</p>
      <fieldset data-calm="minutes"><legend>How long?</legend>${chips('calm-minutes', { ...Object.fromEntries(MINUTES.map((n) => [n, `${n} min`])), own: 'Another time' }, meditation.minutes ?? (usual ? String(settings.meditation) : 'own'))}</fieldset>
      ${(meditation.minutes ?? (usual ? '' : 'own')) === 'own' ? `<label class="field"><span>Minutes</span><input id="calm-own" data-keep inputmode="numeric" autocomplete="off" value="${usual ? '' : settings.meditation}"></label>` : ''}
      <label class="check"><input type="checkbox" data-calm="breath" ${meditation.breath ?? picked.breath ? 'checked' : ''}><span>Show a breathing circle<br><span class="muted small">4 seconds in, 6 out. Breathe normally if it feels uncomfortable or makes you dizzy.</span></span></label>
      ${places.length ? `<label class="field"><span>Picture a place that calms me</span><select data-calm="place"><option value="">No, thanks</option>${places.map((x) => `<option value="${esc(x.id)}" ${meditation.place === x.id ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</select></label>` : ''}
      <label class="check"><input type="checkbox" data-setting="chime" ${settings.chime ? 'checked' : ''}><span>Soft chime at the end</span></label>${button('Begin', 'meditateStart', { cls: 'accent wide' })}</section>
    <section class="card stack full"><h2>Sound</h2>${soundBox(settings, ambient)}<p class="muted small">Optional, and off until you tap Play. Every sound is made on this device and works offline.</p></section>
    ${goodToKnow('meditate')}
    <p class="muted small full">Meditation helps many people feel calmer. It isn't medical treatment. If sitting still makes you feel worse, stop, and try <a href="#reset">something else</a> or talk to someone you trust.</p>`;
}
export function meditateActions({ store, say, render, timer, ambient }) {
  const choice = { kind: 'calm', minutes: null, breath: null, place: null };
  let lock = null, asking = false, ended = null;
  /** Keeps the screen on while someone sits, where the browser allows it. */
  async function screen() {
    const s = store.state.session, want = s?.kind === 'meditation' && isRunning(s) && !view(s, Date.now()).done && !document.hidden;
    if (want && !lock && !asking && navigator.wakeLock) { asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { asking = null; return; } asking = false; } else if (!want && lock) { lock.release(); lock = null; }
  }
  return {
    choice,
    beat(now) {
      const s = store.state.session, mine = s?.kind === 'meditation';
      // Once per session. Afterwards the user may want sound somewhere else.
      if (mine && s.id !== ended && view(s, now).done) { ended = s.id; ambient.stop(); }
      if (mine && isRunning(s)) { const at = $('[data-breath]'), words = breathing(elapsed(s, now)); if (at && at.textContent !== words) at.textContent = words; }
      screen();
    },
    change(target) {
      if (target.matches('[data-sound-pick]')) { store.update((s) => ({ ...s, settings: { ...s.settings, sound: target.value } })); if (ambient.playing) ambient.play(target.value); return true; }
      const field = target.closest('[data-calm]')?.dataset.calm;
      if (!field) return false;
      if (field === 'kind') choice.breath = null;
      choice[field] = field === 'breath' ? target.checked : target.value || null; render(); return true;
    },
    actions: {
      meditateStart() {
        const usual = store.state.settings.meditation, own = $('#calm-own'), minutes = own ? Number(own.value.trim()) : Number(choice.minutes ?? usual);
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) { own?.focus(); return say('Enter whole minutes, from 1 to 180.'); }
        const k = KINDS[choice.kind];
        if (timer.begin({ kind: 'meditation', title: k.name, steps: stepsFor({ name: k.name, minutes }), calm: { kind: choice.kind, breath: choice.breath ?? k.breath, place: choice.place } })) scrollTo(0, 0);
      },
      async soundPlay() { const id = $('[data-sound-pick]')?.value ?? store.state.settings.sound ?? 'rain'; if (!await ambient.play(id)) say("This browser can't play sound here."); },
      soundStop() { ambient.stop(); },
    },
  };
}
