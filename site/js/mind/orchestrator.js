import { addDays } from '../domain/dates.js';
import { sessionMinutes } from '../domain/session.js';
import { completion, isPaused, isTimed } from '../domain/quests.js';
import { habitOutlook, observedDays } from '../ml/habitModel.js';
import { bodyAdvice } from './body.js';
import { goalAdvice } from './goalAdvice.js';
import { habitAdvice } from './habits.js';
import { lifeAdvice } from './life.js';
import { moneyAdvice } from './money.js';

export const MOST = 3;
const WRONG_FOR = 14;
const toMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/** Every open habit's outlook, worked out once per redraw and shared by the screens. */
export function outlooksFor(state, model, today, nowMinutes) {
  const observed = observedDays(state);
  return new Map(state.quests.filter((q) => !q.archived).map((q) => [q.id, habitOutlook(model, state, q, today, nowMinutes, observed)]));
}
/** Minutes already spent today on timed quests, workouts and saved sessions. */
export function minutesUsed(state, today) {
  return state.quests.filter(isTimed).reduce((t, q) => t + (completion(state, q.id, today)?.minutes ?? 0), 0) + state.workoutLogs.filter((l) => l.day === today).reduce((t, l) => t + (l.minutes ?? 35), 0) + sessionMinutes(state, today);
}

/**
 * Asks each engine for suggestions, then decides. It only reads: nothing here changes a record.
 * Order of authority: health rules (inside the body engine), what the user said, then scores.
 * During a break only money is mentioned, because bills don't wait.
 * Returns at most three, and fits them into the time the user said they have.
 */
export function recommend(ctx) {
  const { state, today, nowMinutes } = ctx, { answers, times } = state.mind;
  const all = [habitAdvice, bodyAdvice, moneyAdvice, goalAdvice, lifeAdvice].flatMap((engine) => engine({ ...ctx, times })).filter((r) => r.kind === 'money' || !isPaused(state, today));
  const hidden = (id) => answers.some((a) => a.id === id && (a.answer === 'later' ? a.day === today : a.day > addDays(today, -WRONG_FOR)));
  const putOff = (id) => answers.filter((a) => a.id === id && a.answer === 'later' && a.day > addDays(today, -7)).length;
  const ranked = all.filter((r) => !hidden(r.id)).map((r) => {
    let score = r.score;
    // Something put off again and again is not a top priority, whatever its score says.
    if (putOff(r.id) >= 3) score -= 20;
    const wait = r.time ? toMinutes(r.time) - nowMinutes : 0;
    if (wait > 60) score -= Math.min(15, wait / 30);
    return { ...r, score, later: wait > 0 };
  }).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
  let left = Math.max(0, state.person.minutes - minutesUsed(state, today));
  const chosen = [], perKind = {};
  for (const r of ranked) {
    if (chosen.length === MOST) break;
    if ((perKind[r.kind] ?? 0) >= 2) continue;
    let pick = r;
    if (r.minutes > left) {
      // A short version of something timed is better than nothing. Anything else has to fit.
      if (!r.timed || left < 5) { if (chosen.length || r.minutes > 5) continue; } else pick = { ...r, minutes: left, short: r.minutes };
    }
    chosen.push(pick); perKind[r.kind] = (perKind[r.kind] ?? 0) + 1; left = Math.max(0, left - pick.minutes);
  }
  return { items: chosen, waiting: all.length - chosen.length, left };
}
/** Remembers an answer. Only the latest one per suggestion and day counts. */
export const answer = (state, id, day, value) => ({ ...state, mind: { ...state.mind, answers: [...state.mind.answers.filter((a) => !(a.id === id && a.day === day)), { id, day, answer: value }].slice(-200) } });
