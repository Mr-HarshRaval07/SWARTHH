import { EXERCISES, exercise } from '../data/exercises.js';
import { elapsed, newClock, pause, resume } from '../domain/clock.js';
import { isBest, workoutsThisMonth } from '../domain/encourage.js';
import { nextSession } from '../domain/plan.js';
import { isDue, setCompletion } from '../domain/quests.js';
import { stored, unitName } from '../domain/units.js';
import { canFinish } from '../domain/workoutFilter.js';
import { newId } from '../storage/schema.js';
import { ICON, button, countdown, esc } from './common.js';
import { nameOf } from './planSheet.js';
import { openSheet } from './sheets.js';
import { clockText } from './timer.js';

const LONG = 180, setsOf = (w, id) => w.sets.filter((s) => s.exerciseId === id).length;
/** The exercise to do now: the one the user went to, or the first with sets left. */
export const currentOf = (w) => w.plan.find((p) => p.exerciseId === w.at) ?? w.plan.find((p) => setsOf(w, p.exerciseId) < p.sets) ?? w.plan.at(-1) ?? null;
export const nextOf = (w) => { const now = currentOf(w); if (!now) return null; const i = w.plan.indexOf(now); return [...w.plan.slice(i + 1), ...w.plan.slice(0, i)].find((p) => setsOf(w, p.exerciseId) < p.sets) ?? null; };
export const restLeft = (w, now) => (w.rest ? w.rest.ms - elapsed(w.rest, now) : 0);

export function workoutBar(state, now) {
  const w = state.workout, on = w.clock?.startedAt != null, at = currentOf(w), next = nextOf(w), name = (p) => esc(nameOf(state, p.exerciseId));
  return `<section class="card stack full workbar" id="workbar" aria-label="Workout time"><div class="row"><div><p class="muted small">Total time${w.clock && !on ? ', paused' : ''}</p><p class="total num" data-work-clock role="timer">${clockText(w.clock ? elapsed(w.clock, now) : 0)}</p></div>
    ${w.rest ? `<div><p class="muted small">Rest</p><p class="total num" data-rest>${countdown(restLeft(w, now))}</p></div>` : ''}${button(w.clock ? (on ? 'Pause' : 'Resume') : 'Start the clock', on ? 'workPause' : 'workResume', { key: 'wp' })}</div>
    ${w.rest ? `<div class="row wrap start">${button('Skip rest', 'restSkip')}${button('+30 sec', 'restMore', { key: 'rm' })}</div>` : ''}
    ${at && !w.rest ? `<div class="row"><p class="grow">Now: <strong>${name(at)}</strong>${next ? `<br><span class="muted small">Next: ${name(next)}</span>` : ''}</p>${next ? button(`Next ${ICON.next}`, 'workGo', { data: { id: next.exerciseId }, attrs: `aria-label="Go to ${name(next)}"` }) : ''}</div>` : ''}</section>`;
}

export function workoutActions({ store, say, undoable, chime, notify, today, trainAt }) {
  const change = (f) => store.update((s) => (s.workout ? { ...s, workout: { ...s.workout, ...f(s.workout) } } : s)), now = () => Date.now();
  const both = (w, how, at) => ({ clock: w.clock ? how(w.clock, at) : newClock(at), rest: w.rest && { ...w.rest, ...how(w.rest, at) }, timed: w.timed && { ...w.timed, ...how(w.timed, at) } });
  const go = (id) => document.getElementById(`do-${id}`)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  /** A true and friendly line after a workout. The count includes the one being saved. */
  function cheer(day) { const sets = store.state.workout.sets.length, n = workoutsThisMonth(store.state, day) + 1; return `${sets} ${sets === 1 ? 'set' : 'sets'} done. That's ${n === 1 ? 'your first workout' : `${n} workouts`} this month`; }
  function finish(minutes) {
    const day = today(), id = newId();
    undoable((s) => (s.workout ? s.quests.filter((q) => q.type === 'workout' && isDue(q, day)).reduce((n, q) => setCompletion(n, q.id, day, { done: true }),
      { ...s, workout: null, workoutLogs: [...s.workoutLogs, { id, day, title: s.workout.title, sets: s.workout.sets, ...(minutes ? { minutes } : {}) }] }) : s), 'Workout saved', cheer(day));
    scrollTo(0, 0);
  }
  return {
    /** Every second: true when the rest has just ended. */
    beat() {
      const w = store.state.workout;
      if (!w?.rest || w.rest.startedAt === null) return;
      const left = restLeft(w, now());
      if (left > 0) return;
      change(() => ({ rest: null }));
      if (left > -60_000) { say('Rest over. Next set when you are ready.'); chime(); notify(); }
    },
    log(form) {
      const { state } = store, id = form.dataset.log, x = exercise(id) ?? { id, name: nameOf(state, id) }, data = new FormData(form), reps = Number(data.get('reps')), text = (data.get('weight') ?? '').trim(), units = state.settings.units, weight = stored('weight', Number(text.replace(',', '.') || 0), units);
      if (!Number.isInteger(reps) || reps < 1 || reps > 999) return say(x.hold ? 'Enter the seconds you held.' : 'Enter how many reps you did.');
      if (!(weight >= 0 && weight <= 999)) return say(`Enter the weight in ${unitName('weight', units)}, like 12.5.`);
      const planned = state.workout.plan.find((p) => p.exerciseId === id), best = !x.hold && isBest(state, { exerciseId: id, reps, weight });
      if (!planned) return;
      change((w) => ({ sets: [...w.sets, { exerciseId: id, reps, weight }], at: setsOf(w, id) + 1 >= planned.sets ? null : id, timed: null, clock: w.clock ?? newClock(now()), rest: planned.rest ? { ...newClock(now()), ms: planned.rest * 1000 } : null }));
      if (best) say(`New personal best: ${x.name}. Nice work.`);
    },
    actions: {
      startWorkout() { const day = today(), place = trainAt.take(); store.update((s) => { if (s.workout) return s; const { title, plan, swaps } = nextSession(EXERCISES, s, s.profile.place === 'hybrid' ? place : null); return { ...s, workout: { day, title, plan, sets: [], swaps, clock: newClock(now()), at: null, rest: null, timed: null } }; }); scrollTo(0, 0); },
      undoSet({ id }) { change((w) => { const i = w.sets.findLastIndex((x) => x.exerciseId === id); return i < 0 ? {} : { sets: w.sets.toSpliced(i, 1) }; }); },
      workPause() { const at = now(); change((w) => both(w, pause, at)); }, workResume() { const at = now(); change((w) => both(w, resume, at)); },
      restSkip() { change(() => ({ rest: null })); }, restMore() { change((w) => (w.rest ? { rest: { ...w.rest, ms: Math.min(3_600_000, w.rest.ms + 30_000) } } : {})); },
      workGo({ id }) { change(() => ({ at: id })); go(id); },
      holdStart({ id }) { const at = now(); change(() => ({ timed: { exerciseId: id, ...newClock(at) }, rest: null, at: id })); },
      holdStop({ id }) { const { timed } = store.state.workout; if (!timed) return; const seconds = Math.min(999, Math.max(1, Math.round(elapsed(timed, now()) / 1000))); change(() => ({ timed: null })); const box = document.getElementById(`reps-${id}`); if (box) { box.value = seconds; box.focus(); } say(`${seconds} seconds. Tap Log set to keep it.`); },
      finishWorkout() {
        const w = store.state.workout;
        if (!w || !canFinish(w)) return;
        const minutes = w.clock ? Math.floor(elapsed(w.clock, now()) / 60_000) : 0;
        if (minutes <= LONG) return finish(minutes);
        openSheet('How long did you train?', `<p>The clock ran for ${clockText(minutes * 60_000)}. If you forgot to stop it, correct it here.</p><label class="field"><span>Minutes</span><input name="minutes" inputmode="numeric" autocomplete="off"></label>`, (data) => { const m = Number(data.get('minutes')); if (!Number.isInteger(m) || m < 1 || m > 720) return 'Enter whole minutes, from 1 to 720.'; finish(m); }, { save: 'Save workout' });
      },
      discardWorkout() { undoable((s) => ({ ...s, workout: null }), 'Workout discarded'); },
    },
  };
}
