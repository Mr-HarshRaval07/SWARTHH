import { playLeft } from '../reset/limit.js';
import { elapsed, isRunning, newClock, pause as hold, position, resume } from '../domain/clock.js';
import { lifeOf } from '../domain/life.js';
import { newId } from '../storage/schema.js';
import { ALL, AWAY, EXERCISES, GAMES, KIND_WORDS, MOODS, PROMPTS, SUPPORT, find, soundsUrgent, suggestions } from '../reset/content.js';
import { bubbles } from '../reset/games/bubbles.js';
import { firefly } from '../reset/games/firefly.js';
import { rain } from '../reset/games/rain.js';
import { sorting } from '../reset/games/sorting.js';
import { waves } from '../reset/games/waves.js';
import { tree } from '../reset/games/tree.js';
import { wrap } from '../reset/games/wrap.js';
import { letgo } from '../reset/games/letgo.js';
import { chimes } from '../reset/games/chimes.js';
import { createFx } from '../audio/effects.js';
import { zen } from '../reset/games/zen.js';
import { goodToKnow } from './learn.js';
import { $, ICON, button, countdown, dayText, esc, freeToast } from './common.js';

const PLAY = { wrap, letgo, chimes, bubbles, firefly, zen, rain, waves, sorting, tree };
/** The sound that suits each game. It plays only when asked for, and stops with the game. */
const FITS = { rain: 'rain', waves: 'ocean', tree: 'forest', zen: 'stream', firefly: 'night', bubbles: 'drift', sorting: 'drift', letgo: 'stream', wrap: null, chimes: null, breathing: 'breath' };
let sound = null;
/** `wish` reads and keeps whether games may make sound: true, false, or null before the first answer. */
export function useSound(player, favourite, wish) { sound = { player, favourite, wish, mine: false }; }
const fx = createFx({ volume: () => sound?.wish.volume() ?? 50, onPlay: (name) => { const at = $('.play-space', stage); if (at) at.dataset.heard = name; } });
/** Choices live only here, in memory. A mood is never written to storage. */
const now = { mood: null, support: null, open: false };
export function choose(values) { Object.assign(now, values); }

export const HELP = `<p><strong>If you might hurt yourself, or you are in danger, please get help from a person right now.</strong></p>
  <ul class="plain"><li><a class="btn" href="tel:112">Call 112</a> <span class="small">Emergency number in India</span></li><li><a class="btn" href="tel:14416">Call 14416</a> <span class="small">Tele-MANAS, free mental health support in India, day and night</span></li></ul>
  <p class="small">In another country, call your local emergency number. If you can, stay near someone you trust and tell them how bad it is.</p>`;
const heart = (kit, id) => `<button type="button" class="icon heart" data-do="keep" data-id="${id}" data-k="keep${id}" aria-pressed="${kit.includes(id)}" aria-label="${kit.includes(id) ? 'Remove from' : 'Add to'} My Reset Kit: ${esc(find(id).name)}">${ICON.heart}</button>`;
const tile = (g, closed) => `<li><button type="button" class="tile" ${closed ? 'disabled' : ''} data-do="resetOpen" data-id="${g.id}"><img src="art/${g.art}.svg" alt="" width="320" height="400"><span class="play">${ICON.play}</span><span class="caption"><strong>${g.name}</strong><span>${g.line}</span></span></button></li>`;
const row = (x, kit) => `<li class="row"><button type="button" class="grow plainrow" data-do="${x.kind === 'away' ? 'resetAway' : 'resetOpen'}" data-id="${x.id}"><strong>${esc(x.name)}</strong><br><span class="muted small">${esc(x.line)}</span></button>${heart(kit, x.id)}</li>`;
const withKind = (list) => list.map((x) => find(x.id));

export function resetScreen({ state, today, reason }) {
  const hobbies = [...lifeOf(state, 'hobby'), ...lifeOf(state, 'relax')];
  const { kit, notes, messages } = state.reset, left = playLeft(state, today), offered = now.support ? suggestions(now.support, now.mood).map(find) : [];
  return `<section class="scene full" style="--art:url(art/reset.svg)"><div class="scene-text"><p class="eyebrow">${ICON.reset} RESET</p><h1>Need a moment for yourself?</h1><p>You don't have to be productive right now. Let's help you feel a little better first.</p>
      <p class="small">Nothing here gives points, and what you choose here isn't saved unless you ask. Only today's total playing time is counted.</p></div></section>
  <section class="card stack full"><h2>How are you feeling? <span class="muted small">Optional</span></h2><div class="chips" role="group" aria-label="Mood">${Object.entries(MOODS).map(([id, name]) => `<button type="button" class="btn" data-do="resetMood" data-id="${id}" data-k="mood${id}" aria-pressed="${now.mood === id}">${name}</button>`).join('')}</div>
      ${now.mood ? `<p>${KIND_WORDS[now.mood]}</p>` : ''}
      <h2>What would help?</h2><div class="chips" role="group" aria-label="Support">${Object.entries(SUPPORT).map(([id, name]) => `<button type="button" class="btn" data-do="resetSupport" data-id="${id}" data-k="sup${id}" aria-pressed="${now.support === id}">${name}</button>`).join('')}</div>
      ${reason ? `<p class="quote" role="status">${esc(reason.text)}</p>` : ''}${lifeOf(state, 'reason').length && now.support ? `<div>${button(reason ? 'Another of my reasons' : 'Show me one of my reasons', 'lifeReason')}</div>` : ''}${hobbies.length && ['distract', 'move', 'space'].includes(now.support) ? `<p>You like ${new Intl.ListFormat('en-GB').format(hobbies.slice(0, 3).map((x) => esc(x.text)))}. Ten minutes of that counts as a break too.</p>` : ''}${offered.length ? `<ul class="plain" id="offered">${offered.filter((x) => left || x.kind !== 'game').slice(0, 4).map((x) => row(x, kit)).join('')}</ul>` : ''}</section>
  <section class="stack full"><div class="row wrap"><h2>Play</h2><span class="muted small num" id="play-left">${left ? `${Math.ceil(left / 60_000)} of 30 minutes left today, for all games together` : 'Done for today'}</span></div>${left ? '' : '<p class="card alert">You have played for 30 minutes today. The games open again tomorrow. The exercises, writing and help below are always here.</p>'}<ul class="tiles">${GAMES.map((g) => tile(g, !left)).join('')}</ul></section>
  <div class="stack column"><section class="card stack"><h2>Relax</h2><p><a class="link" href="#meditate">Meditate, 1 to 180 minutes</a></p><ul class="plain">${withKind(EXERCISES).map((x) => row(x, kit)).join('')}</ul><p class="muted small">Simple exercises for a calm minute. They aren't medical treatment.</p></section>
    <section class="card stack"><h2>Let it out</h2><p>${PROMPTS.out.line} Closing the page erases it, unless you choose to keep it.</p><div class="row wrap start">${button('Write', 'resetWrite', { data: { id: 'out' } })}${button('Help me figure it out', 'resetWrite', { data: { id: 'figure' } })}</div><p>Too much in your head at night? Write down what is waiting for tomorrow.</p><div>${button('Clear my mind', 'clearMind')}</div></section></div>
  <div class="stack column"><section class="card stack"><h2>Step away</h2><ul class="plain">${withKind(AWAY).map((x) => row(x, kit)).join('')}</ul></section>
    <section class="card stack" id="kit"><h2>My Reset Kit</h2>${kit.length || messages.length ? `<ul class="plain">${kit.map(find).filter(Boolean).map((x) => row(x, kit)).join('')}${messages.map((m) => `<li class="row"><p class="grow">“${esc(m.text)}”</p><button class="link" data-do="resetDropMessage" data-id="${esc(m.id)}" aria-label="Remove message">Remove</button></li>`).join('')}</ul>` : '<p class="muted">Tap a heart to keep what helps you here.</p>'}<div>${button('Add a comforting message', 'resetMessage')}</div>
      ${notes.length ? `<details id="kept-notes"><summary>Writing you kept (${notes.length})</summary><ul class="plain">${notes.toReversed().map((x) => `<li class="stack tight"><p class="muted small">${dayText(x.day, today)}</p><p class="prose">${esc(x.text)}</p><div>${button('Delete', 'resetDropNote', { data: { id: x.id }, cls: 'danger' })}</div></li>`).join('')}</ul></details>` : ''}</section></div>
  ${goodToKnow('reset')}
  <details class="card full" id="help"><summary>Need help from a person now?</summary>${HELP}</details>
  <p class="muted small full">RESET can't diagnose or treat anything. If this has lasted a while, a doctor, a counsellor or someone you trust can help.</p>`;
}

// ---- The full-screen place where games, exercises and writing happen ----
const stage = $('#stage');
let stop = null, after = null;
// The browser reports a close a moment later. If something new is open by then, it must be left alone.
/** Sound that was started here ends here. Sound that was already playing goes on. */
function quiet() { if (sound?.mine) { sound.mine = false; sound.player.stop(); } }
stage.addEventListener('close', () => { if (stage.open) return; quiet(); stop?.(); stop = null; stage.innerHTML = ''; const f = after; after = null; f?.(); });
export function openStage(name, body, cls, then, fits = null) {
  freeToast(stage); stop?.(); stop = null; stage.className = cls; stage.setAttribute('aria-label', name); after = then;
  stage.innerHTML = `<header class="row"><h2>${name}</h2>${fits && sound ? '<button type="button" class="btn" data-stage-sound aria-pressed="false">Sound</button>' : ''}<button type="button" class="btn" data-close>Stop</button></header>${body}`;
  const noise = $('[data-stage-sound]', stage);
  if (noise && cls !== 'game') { const paint = () => noise.setAttribute('aria-pressed', String(sound.player.playing !== null || sound.player.loading)); paint(); noise.onclick = async () => { if (sound.player.playing || sound.player.loading) { sound.player.stop(); sound.mine = false; } else { sound.mine = true; const started = sound.player.play(FITS[fits] ?? sound.favourite() ?? 'rain'); paint(); if (!await started) noise.disabled = true; else if (sound.mine && !stage.open) quiet(); } paint(); }; }
  $('[data-close]', stage).onclick = () => stage.close(); if (!stage.open) stage.showModal();
}
/** One button for everything a game can play: its own small sounds, and a quiet background where one fits. */
function gameSound(id) {
  const noise = $('[data-stage-sound]', stage), { player, wish } = sound, ask = document.createElement('div');
  const paint = () => noise.setAttribute('aria-pressed', String(fx.on));
  function set(on, save = true) {
    fx.set(on); if (save) wish.set(on); ask.remove(); paint();
    if (!on) { if (player.playing || player.loading) player.stop(); sound.mine = false; } else if (FITS[id] && !player.playing && !player.loading) { sound.mine = true; player.play(FITS[id]).then(() => { if (sound.mine && !stage.open) quiet(); }); }
  }
  noise.onclick = () => set(!fx.on); paint();
  if (wish.get()) set(true, false);
  else if (wish.get() === null) { ask.className = 'sound-ask row'; ask.innerHTML = '<span class="grow">Turn on sound?</span><button type="button" class="btn accent" data-yes>Yes</button><button type="button" class="btn" data-no>No</button>'; $('header', stage).after(ask); $('[data-yes]', ask).onclick = () => set(true); $('[data-no]', ask).onclick = () => set(false); }
}
/** `clock` counts playing time: left() in milliseconds, add(ms). Time counts only while the game is on screen. */
export function play(id, then, clock) {
  if (clock.left() <= 0) return;
  const g = GAMES.find((x) => x.id === id);
  openStage(g.name, `<div class="play-space"></div><p class="small hint-line">${g.help}</p>`, 'game', then, id);
  const end = PLAY[id]($('.play-space', stage), { fx, help: HELP }), hint = $('.hint-line', stage), about = document.createElement('p');
  about.className = 'small hint-line num'; about.setAttribute('role', 'status'); hint.after(about);
  if (sound) gameSound(id);
  let last = Date.now(), unsaved = 0, told = '';
  const save = () => { if (unsaved > 0) { clock.add(unsaved); unsaved = 0; } };
  const count = () => { const t = Date.now(); if (!document.hidden) unsaved += Math.min(2000, Math.max(0, t - last)); last = t; };
  const timer = setInterval(() => {
    count(); if (unsaved >= 5000) save();
    const left = clock.left() - unsaved, words = left <= 60_000 ? 'Last minute for today' : left <= 5 * 60_000 ? 'About 5 minutes left today' : '';
    if (words !== told) about.textContent = told = words;
    if (left <= 0) { stop?.(); stop = null; finished(); }
  }, 500);
  addEventListener('pagehide', save);
  stop = () => { clearInterval(timer); removeEventListener('pagehide', save); count(); save(); end(); fx.stop(); };
}
/** The day's playing time is used up. It ends kindly, and what helps stays open. */
function finished() {
  stage.className = 'guide-stage';
  stage.innerHTML = `<header class="row"><h2>That's enough play for today</h2></header><div class="guide"><p class="step" role="status">You had your 30 minutes of play. Hopefully you feel a little lighter.</p><p>The games open again tomorrow. Breathing exercises, writing and help stay open all day.</p><div class="tools"><button type="button" class="btn accent" data-close>OK</button></div></div>`;
  $('[data-close]', stage).onclick = () => stage.close(); $('[data-close]', stage).focus();
}
export function guide(id, then) {
  const x = EXERCISES.find((e) => e.id === id), steps = x.steps ?? Array.from({ length: x.rounds }, () => x.breath).flat();
  openStage(x.name, `<div class="guide"><div class="breath ${x.breath ? '' : 'still'}" aria-hidden="true"></div><p class="step" role="status"></p><p class="num muted" data-left aria-hidden="true"></p>${x.note ? `<p class="small muted">${x.note}</p>` : ''}</div><div class="tools"><button type="button" class="btn" data-pause>Pause</button><button type="button" class="btn" data-skip>${x.breath ? 'Finish' : 'Next'}</button></div>`, 'guide-stage', then, id);
  const parts = steps.map(([name, seconds]) => ({ name, ms: seconds * 1000 }));
  let clock = newClock(Date.now()), at = 0;
  const step = $('.step', stage), time = $('[data-left]', stage), orb = $('.breath', stage), pause = $('[data-pause]', stage);
  const show = () => { step.textContent = steps[at][0]; if (x.breath) { orb.style.transitionDuration = `${steps[at][1]}s`; orb.classList.toggle('in', at % 2 === 0); } };
  function end() {
    clearInterval(timer); step.textContent = 'That was all. Stay as long as you like.'; time.textContent = ''; $('.tools', stage).remove(); orb.classList.remove('in');
  }
  function tick() { const p = position(parts, elapsed(clock, Date.now())); if (p.done) return end(); if (p.index !== at) { at = p.index; show(); } time.textContent = x.breath ? Math.max(1, Math.ceil(p.left / 1000)) : countdown(p.left); }
  const timer = setInterval(tick, 200);
  pause.onclick = () => { const on = isRunning(clock), t = Date.now(); clock = on ? hold(clock, t) : resume(clock, t); pause.textContent = on ? 'Continue' : 'Pause'; if (on) orb.classList.remove('in'); else show(); };
  $('[data-skip]', stage).onclick = () => { if (x.breath) return end(); clock = { ...clock, elapsed: clock.elapsed + position(parts, elapsed(clock, Date.now())).left }; tick(); };
  stop = () => clearInterval(timer); requestAnimationFrame(show);
}
export function write(id, { save, then }) {
  const p = PROMPTS[id];
  openStage(p.title, `<div class="write stack"><p>${p.line} <strong>Nothing is saved unless you tap Keep.</strong></p>${p.ask.map((q, i) => `<label class="field"><span>${q}</span><textarea rows="${id === 'out' ? 4 : 3}" data-i="${i}" autocomplete="off"></textarea></label>`).join('')}<section class="card alert stack" id="urgent" hidden>${HELP}<p class="small">Some words here suggested you may be in danger. This was noticed on this device only, and nobody was told.</p></section>
    <div class="row wrap start"><button type="button" class="btn accent" data-letgo>Let it go</button><button type="button" class="btn" data-keepnote>Keep it on this device</button></div><p class="small muted">Kept writing is stored on this device without a password, and it is part of your backup files. You can delete it at any time.</p></div>`, 'writing', then);
  const boxes = [...stage.querySelectorAll('textarea')], text = () => boxes.map((b) => (b.value.trim() ? `${p.ask[b.dataset.i]}\n${b.value.trim()}` : '')).filter(Boolean).join('\n\n');
  const check = () => { $('#urgent', stage).hidden = !soundsUrgent(boxes.map((b) => b.value).join('\n')); };
  stage.oninput = check; stop = () => { stage.oninput = null; };
  $('[data-keepnote]', stage).onclick = () => { const t = text(); if (!t) { boxes[0].focus(); return; } save({ id: newId(), text: t }); stage.close(); };
  $('[data-letgo]', stage).onclick = () => { boxes.forEach((b) => { b.value = ''; }); stage.close(); };
}
/** An optional goodbye. Closing it any way is fine, and the answer is not stored. */
export function gentleReturn({ go }) {
  openStage('Back again', `<div class="guide"><p class="step">How do you feel now?</p><div class="chips" role="group" aria-label="How you feel"><button type="button" class="btn" data-feel="better">I feel a little better</button><button type="button" class="btn" data-feel="same">No difference</button><button type="button" class="btn" data-feel="worse">I feel worse</button><button type="button" class="btn" data-feel="skip">I don't want to answer</button></div><div class="stack" data-answer></div>
    <div class="tools"><button type="button" class="btn accent" data-go="today">Continue my day</button><button type="button" class="btn" data-go="reset">Take more time</button><button type="button" class="btn" data-go="done">Done for today</button></div></div>`, 'guide-stage', null);
  const words = { better: "Good. You don't need to do anything with that.", same: "That's okay. Some moments don't change quickly.", worse: "Thank you for being honest. Be kind to yourself now, and consider talking to someone you trust.", skip: 'No problem at all.' };
  stage.querySelectorAll('[data-feel]').forEach((b) => { b.onclick = () => { $('[data-answer]', stage).innerHTML = `<p role="status">${words[b.dataset.feel]}</p>${b.dataset.feel === 'worse' ? `<div class="card alert stack">${HELP}</div>` : ''}`; }; });
  stage.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { stage.close(); go(b.dataset.go); }; });
}
export const inKit = (id) => ALL.some((x) => x.id === id);
