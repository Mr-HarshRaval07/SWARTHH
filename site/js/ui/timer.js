import { ACTIVITIES, LONGEST, dayOf, finishSession, paceOf, pauseSession, questFor, resumeSession, startSession, stepsFor, view, workedMs } from '../domain/session.js';
import { dayKey } from '../domain/dates.js';
import { distance, fromDistance, unitName } from '../domain/units.js';
import { newId } from '../storage/schema.js';
import { ICON, button, chips, countdown, dayText, esc, plural } from './common.js';
import { confirmSheet, openSheet } from './sheets.js';

const CHOICES = Object.entries(ACTIVITIES).filter(([id]) => id !== 'meditation');
/** 1:05:09 for long times, 5:09 for short ones. */
export const clockText = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return h ? `${h}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const minutesText = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
/** What the big clock says: time left in this part, or time so far when it is open-ended. */
export const bigClock = (session, now) => { const v = view(session, now); return v.open ? clockText(v.ms) : v.done ? '0:00' : countdown(v.left); };

const PRESETS = { open: 'No limit', 15: '15 min', 25: '25 min', 45: '45 min', 60: '1 hour', own: 'Another time' };
export function sessionCard(session, now) {
  const v = view(session, now), paused = session.startedAt === null, next = session.steps[v.index + 1], rounds = session.steps.filter((s) => s.kind === 'work').length, round = session.steps.slice(0, v.index + 1).filter((s) => s.kind === 'work').length;
  if (v.done) return `<section class="card stack full timing" id="session"><p class="eyebrow">${ICON.clock} ${esc(session.title)}</p><h2>Time's up</h2><p>How did it go? Nothing is saved until you say so.</p><div class="row wrap start">${button('Save it', 'sessionFinish', { cls: 'accent' })}${button("Don't save", 'sessionDrop')}</div></section>`;
  return `<section class="card stack full timing" id="session"><p class="eyebrow">${ICON.clock} ${esc(session.title)}${paused ? ' · paused' : ''}</p>
    ${v.step ? `<h2>${v.step.kind === 'rest' ? 'Break' : esc(v.step.name)}${rounds > 1 ? ` <span class="muted small">round ${round} of ${rounds}</span>` : ''}</h2>` : ''}
    <p class="clock num" data-session-clock role="timer" aria-label="${v.open ? 'Time so far' : 'Time left'}">${bigClock(session, now)}</p>
    <p class="muted small num"><span data-session-total>${clockText(v.ms)}</span> since you started${next ? `. Next: ${next.kind === 'rest' ? 'break' : esc(next.name)}, ${countdown(next.ms)}` : ''}</p>
    <div class="row wrap start">${paused ? button('Resume', 'sessionResume', { cls: 'accent', key: 'sp' }) : button('Pause', 'sessionPause', { cls: 'accent', key: 'sp' })}${v.step?.kind === 'rest' ? button('Skip the break', 'sessionSkip') : ''}${button('Finish', 'sessionFinish')}${button('Cancel', 'sessionDrop', { cls: 'danger' })}</div></section>`;
}
const record = (s, today, units, goals) => { const goal = goals.find((g) => g.id === s.goalId), pace = paceOf(s);
  return `<li><button class="item" data-do="sessionEdit" data-id="${esc(s.id)}" data-k="se${esc(s.id)}"><span class="grow">${esc(s.title)}<br><span class="muted small">${dayText(s.day, today)}${goal ? ` · ${esc(goal.name)}` : ''}${s.distance ? ` · ${distance(s.distance, units)}, ${countdown(pace * 60_000 * fromDistance(1, units) / 1000)} per ${unitName('distance', units)}` : ''}</span></span><span class="num">${minutesText(s.minutes)}${s.planned && s.minutes < s.planned ? `<br><span class="muted small">of ${minutesText(Math.round(s.planned))}</span>` : ''}</span></button></li>`; };

export function timerScreen({ state, today, now }) {
  const { session, sessions, settings } = state, week = sessions.filter((s) => s.day > dayKey(new Date(now - 7 * 86_400_000)));
  return `<header class="full row"><h1>Timer</h1></header>
  ${session ? sessionCard(session, now) : `<section class="card stack full"><h2>What are you going to do?</h2><div class="choices">${CHOICES.map(([id, a]) => button(a.name, 'sessionStart', { data: { kind: id } })).join('')}</div>
    <p class="muted small">For meditation there is <a href="#meditate">a calmer place</a>, and gym or home workouts start in <a href="#train">Train</a>.</p></section>`}
  <section class="stack full"><div class="row"><h2>Your sessions</h2>${week.length ? `<span class="muted small num">${minutesText(week.reduce((t, s) => t + s.minutes, 0))} in 7 days</span>` : ''}</div>
    ${sessions.length ? `<ul class="list">${sessions.toSorted((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).slice(0, 30).map((s) => record(s, today, settings.units, state.goals)).join('')}</ul>${sessions.length > 30 ? `<p class="muted small">The newest 30 of ${sessions.length}.</p>` : ''}` : '<p class="muted">Sessions you save appear here. Tap one to correct it.</p>'}</section>
  <p class="muted small full">SWARTHH doesn't use GPS, so distances are the ones you type. Time by itself earns no XP. Reading and meditation count towards their quests when you say so.</p>`;
}

const wholeMinutes = (v, most = LONGEST) => { const n = Number(String(v).trim()); return Number.isInteger(n) && n >= 1 && n <= most ? n : null; };
const readDistance = (text, units) => { const t = String(text ?? '').trim(); if (!t) return { metres: null }; const n = /^\d{1,4}([.,]\d{1,3})?$/.test(t) ? Number(t.replace(',', '.')) : 0, metres = Math.round(fromDistance(n, units)); return metres >= 1 && metres <= 1_000_000 ? { metres } : { error: `Enter the distance in ${unitName('distance', units)}, like 5 or 5.2.` }; };

export function timerActions({ store, say, undoable, chime, notify, today }) {
  const now = () => Date.now(), session = () => store.state.session;
  let seen = null;
  const part = () => { const s = session(); if (!s) return null; const v = view(s, now()); return `${s.id}:${v.done ? 'done' : v.index}`; };
  /** Called every second. Returns true when a part has just ended, so the screen needs drawing again. */
  function beat() {
    const at = part(), before = seen, s = session();
    seen = at;
    if (!s || !before || at === before || before.split(':')[0] !== s.id) return at !== before;
    const v = view(s, now());
    say(v.done ? `${s.title}: time's up.` : v.step.kind === 'rest' ? `Break for ${countdown(v.step.ms)}.` : 'The break is over.'); chime(); notify();
    return true;
  }
  function fields(s, { minutes, metres, units }) {
    return `<label class="field"><span>Minutes</span><input name="minutes" inputmode="numeric" autocomplete="off" value="${minutes}"></label>
      ${ACTIVITIES[s.kind].moves ? `<label class="field"><span>Distance in ${unitName('distance', units)}, if you know it</span><input name="distance" inputmode="decimal" autocomplete="off" value="${metres ? Math.round(metres / fromDistance(1, units) * 100) / 100 : ''}"></label>` : ''}`;
  }
  const read = (data, units) => { const minutes = wholeMinutes(data.get('minutes')), d = readDistance(data.get('distance'), units); return !minutes ? { error: `Enter whole minutes, from 1 to ${LONGEST}.` } : d.error ? d : { minutes, distance: d.metres }; };
  return {
    beat,
    /** Starts a session unless one is open already, so none gets lost. */
    begin(options) { if (session()) { say('A session is already open. Finish or cancel it first.'); return false; } store.update((s) => startSession(s, { id: newId(), ...options }, now())); seen = part(); return true; },
    actions: {
      sessionStart({ kind = 'study', goal: goalId = '' }) {
        if (session()) { location.hash = 'timer'; return say('A session is already open. Finish or cancel it first.'); }
        const a = ACTIVITIES[kind], goals = store.state.goals.filter((g) => !g.closed), chosen = goals.find((g) => g.id === goalId), work = ['study', 'focus', 'read'].includes(kind);
        const form = openSheet(chosen ? 'Work on a goal' : a.name, `<label class="field"><span>Name</span><input name="title" maxlength="60" autocomplete="off" value="${esc(chosen?.name ?? (kind === 'other' ? '' : a.name))}"></label>
          <fieldset><legend>How long?</legend>${chips('time', PRESETS, work ? '45' : 'open')}</fieldset><label class="field" data-own hidden><span>Minutes</span><input name="own" inputmode="numeric" autocomplete="off"></label>
          <fieldset data-breaks><legend>Breaks</legend>${chips('rest', { 0: 'None', 5: '5 min', 10: '10 min', 15: '15 min' }, work ? '10' : '0')}</fieldset><fieldset data-rounds><legend>How many times?</legend>${chips('rounds', { 1: 'Once', 2: 'Twice', 3: '3 times', 4: '4 times' }, '1')}</fieldset>
          ${goals.length ? `<label class="field"><span>For a goal</span><select name="goal"><option value="">None</option>${goals.map((g) => `<option value="${esc(g.id)}" ${g.id === goalId ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>` : ''}
          <p class="small" data-plan role="status"></p>`, (data) => {
          const title = data.get('title').trim(), own = data.get('time') === 'own', minutes = data.get('time') === 'open' ? null : wholeMinutes(own ? data.get('own') : data.get('time'), 240);
          if (!title) return 'Give it a name.';
          if (own && !minutes) return 'Enter whole minutes, from 1 to 240.';
          const rounds = minutes ? Number(data.get('rounds')) : 1;
          store.update((s) => startSession(s, { id: newId(), kind, title, goalId: data.get('goal') || null, steps: stepsFor({ name: title, minutes, rest: rounds > 1 ? Number(data.get('rest')) : 0, rounds }) }, now())); seen = part();
          location.hash = 'timer';
        }, { save: 'Start' });
        const f = form.elements, update = () => { const length = f.time.value, limited = length !== 'open', rounds = Number(f.rounds.value), rest = Number(f.rest.value), m = length === 'own' ? wholeMinutes(f.own.value, 240) : Number(length);
          form.querySelector('[data-own]').hidden = length !== 'own'; form.querySelector('[data-rounds]').hidden = !limited; form.querySelector('[data-breaks]').hidden = !limited || rounds < 2;
          form.querySelector('[data-plan]').textContent = !limited ? 'It counts up until you finish.' : m ? `${rounds > 1 ? `${rounds} times ${m} minutes${rest ? ` with ${rest}-minute breaks` : ''}. ` : ''}${minutesText(m * rounds + rest * (rounds - 1))} in all.` : ''; };
        form.addEventListener('input', update); update();
      },
      sessionPause() { if (session()) store.update((s) => pauseSession(s, now())); }, sessionResume() { if (session()) store.update((s) => resumeSession(s, now())); },
      sessionSkip() { const v = view(session(), now()); if (v.step?.kind === 'rest') { store.update((s) => ({ ...s, session: { ...s.session, elapsed: s.session.elapsed + v.left } })); seen = part(); } },
      sessionDrop() { undoable((s) => ({ ...s, session: null }), 'Session cancelled. Nothing was saved'); },
      sessionFinish() {
        const s = session();
        if (!s) return;
        const at = now(), units = store.state.settings.units, minutes = Math.floor(workedMs(s, at) / 60_000), quest = questFor(store.state, s, dayOf(s, at));
        if (!minutes) return confirmSheet('Less than a minute so far', "There's nothing to save yet. Keep going, or stop without saving.", 'Stop without saving', () => { store.update((x) => ({ ...x, session: null })); say('Stopped.'); }, { danger: false });
        // The clock waits while the form is open, so thinking about the answer isn't counted. One that already ended keeps its end, because that says which day it belongs to.
        const ran = s.startedAt !== null && !view(s, at).done; if (ran) store.update((x) => pauseSession(x, at));
        let saved = false;
        openSheet(s.title, `${fields(s, { minutes, units })}<p class="muted small">Change the minutes if you were away for part of it.</p>${quest ? `<label class="check"><input type="checkbox" name="count" checked><span>Count it for “${esc(quest.name)}”</span></label>` : ''}`, (data) => {
          const r = read(data, units);
          if (r.error) return r.error;
          saved = true;
          undoable((x) => (x.session?.id === s.id ? finishSession(x, { ...r, count: data.get('count') === 'on' }, at) : x), `Saved: ${s.title}, ${minutesText(r.minutes)}`);
        }, { save: 'Save session' });
        document.querySelector('#sheet').addEventListener('close', () => { if (!saved && ran && session()?.id === s.id) store.update((x) => resumeSession(x, now())); }, { once: true });
      },
      sessionEdit({ id }) {
        const units = store.state.settings.units, s = store.state.sessions.find((x) => x.id === id), form = openSheet('Correct a session', `<p><strong>${esc(s.title)}</strong>, ${dayText(s.day, today())}</p>${fields(s, { minutes: s.minutes, metres: s.distance, units })}${s.questId ? '<p class="muted small">Its quest was already counted. Changing this list doesn\'t change the quest.</p>' : ''}`, (data) => {
          const r = read(data, units);
          if (r.error) return r.error;
          undoable((x) => ({ ...x, sessions: x.sessions.map((y) => (y.id === id ? { ...y, ...r } : y)) }), 'Session corrected');
        }, { remove: 'Delete session' });
        form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { document.querySelector('#sheet').close(); undoable((x) => ({ ...x, sessions: x.sessions.filter((y) => y.id !== id) }), 'Session deleted'); } });
      },
    },
  };
}
export const goalMinutes = (state, id) => state.sessions.filter((s) => s.goalId === id).reduce((t, s) => t + s.minutes, 0);
export const sessionsLine = (state, id) => { const n = state.sessions.filter((s) => s.goalId === id).length; return n ? `${minutesText(goalMinutes(state, id))} in ${plural(n, 'session')}` : ''; };
