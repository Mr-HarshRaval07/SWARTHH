import { dayKey } from './dates.js';
import { elapsed, endsAt, lengthOf, newClock, pause, position, resume } from './clock.js';
import { isDue } from './quests.js';
import { creditMinutes } from './timer.js';

/** Things worth timing. A chore or a plain habit has no timer on purpose. `moves` ones can have a distance the user types. */
export const ACTIVITIES = {
  run: { name: 'Running', moves: true }, walk: { name: 'Walking', moves: true }, cycle: { name: 'Cycling', moves: true }, stretch: { name: 'Stretching' }, yoga: { name: 'Yoga' },
  read: { name: 'Reading', quest: 'reading' }, study: { name: 'Study' }, focus: { name: 'Focus' }, other: { name: 'Something else' }, meditation: { name: 'Meditation', quest: 'meditation' },
};
const MINUTE = 60_000;
export const LONGEST = 12 * 60;
/** One activity, or activity and break taking turns. No minutes means open-ended. */
export function stepsFor({ name, minutes = null, rest = 0, rounds = 1 }) {
  if (!minutes) return [];
  const out = [];
  for (let i = 0; i < rounds; i++) { out.push({ name, kind: 'work', ms: minutes * MINUTE }); if (rest && i < rounds - 1) out.push({ name: 'Break', kind: 'rest', ms: rest * MINUTE }); }
  return out;
}
export const startSession = (state, { id, kind, title, steps, goalId = null, calm = null }, now) => ({ ...state, session: { id, kind, title, steps, goalId, calm, ...newClock(now) } });
export const pauseSession = (state, now) => ({ ...state, session: { ...state.session, ...pause(state.session, now) } });
export const resumeSession = (state, now) => ({ ...state, session: { ...state.session, ...resume(state.session, now) } });

/** What to show now: { ms, open, done, index, step, left, over }. An open-ended session is never done by itself. */
export function view(session, now) {
  const ms = elapsed(session, now), at = position(session.steps, ms);
  return { ...at, ms, open: !session.steps.length };
}
/** Minutes of activity, without breaks and without anything after the planned end. */
export function workedMs(session, now) {
  let left = elapsed(session, now), worked = 0;
  if (!session.steps.length) return left;
  for (const s of session.steps) { const part = Math.min(left, s.ms); if (s.kind !== 'rest') worked += part; left -= part; if (left <= 0) break; }
  return worked;
}
/** The day a session belongs to: when it ended, not when the user came back to the page. */
export function dayOf(session, now) {
  const end = session.steps.length ? endsAt(session, lengthOf(session.steps)) : null;
  return dayKey(new Date(end === null ? now : Math.min(now, end)));
}
/** The quest that this kind of session can count towards, if it is planned for that day. */
export const questFor = (state, session, day) => { const type = ACTIVITIES[session.kind]?.quest; return type ? state.quests.find((q) => q.type === type && !q.archived && isDue(q, day)) ?? null : null; };

/**
 * Saves what the user confirmed. Nothing is saved by time alone, and time alone earns nothing.
 * The same session can't be saved twice, because its id is already in the list.
 */
export function finishSession(state, { minutes, distance = null, count = false }, now) {
  const { session } = state;
  if (!session || state.sessions.some((s) => s.id === session.id)) return { ...state, session: null };
  const day = dayOf(session, now), quest = count ? questFor(state, session, day) : null, planned = session.steps.filter((s) => s.kind !== 'rest').reduce((t, s) => t + s.ms, 0) / MINUTE;
  const record = { id: session.id, kind: session.kind, title: session.title, day, minutes, planned: planned || null, distance, goalId: session.goalId, questId: quest?.id ?? null };
  const next = { ...state, session: null, sessions: [...state.sessions, record] };
  return quest ? creditMinutes(next, quest, day, minutes, now) : next;
}
export const sessionMinutes = (state, day) => state.sessions.filter((s) => s.day === day && !s.questId).reduce((t, s) => t + s.minutes, 0);
/** Minutes for one kilometre, from a distance the user typed. */
export const paceOf = (s) => (s.distance && s.minutes ? s.minutes / (s.distance / 1000) : null);
