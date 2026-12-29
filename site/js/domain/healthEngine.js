import { addDays, daysBetween } from './dates.js';
import { split } from './workoutFilter.js';

/**
 * Fixed health rules. Nothing here learns, and no model may override it.
 * BMI, weight, age and injuries stay in this file and the screens. They never reach js/ml/.
 */
const ADULT = 20;
/** BMI = kilograms / metres squared. Adult ranges are used only when the age is known to be 20 or more. */
export function bmi(profile) {
  const { height = null, weight = null, age = null } = profile ?? {};
  if (!(height > 0) || !(weight > 0)) return { status: 'missing' };
  const value = Math.round((weight / (height / 100) ** 2) * 10) / 10;
  if (age === null) return { status: 'no-age', value };
  if (age < ADULT) return { status: 'young', value };
  return { status: 'adult', value, range: value < 18.5 ? 'below' : value < 25 ? 'usual' : value < 30 ? 'above' : 'well-above' };
}

/**
 * Whether today suits a workout: 'ready', 'rest' (advised) with a reason, or 'done'.
 * It is advice about recovery. The user can still train, and pain always means stop.
 */
export function recovery(state, today) {
  const days = new Set(state.workoutLogs.map((l) => l.day));
  if (days.has(today)) return { status: 'done' };
  const last = [...days].filter((d) => d < today).sort().at(-1) ?? null, since = last && daysBetween(last, today);
  let run = 0; for (let d = addDays(today, -1); days.has(d); d = addDays(d, -1)) run++;
  const week = [...days].filter((d) => d > addDays(today, -7) && d < today).length, plan = state.profile?.daysPerWeek ?? 3;
  if (run >= 3) return { status: 'rest', reason: 'run', run, last, since };
  // Up to three days a week every session works the whole body, so the same muscles need the day between.
  if (run >= 1 && split(plan).length === 1) return { status: 'rest', reason: 'same', run, last, since };
  if (week >= Math.max(plan, 1) + 1) return { status: 'rest', reason: 'week', week, last, since };
  return { status: 'ready', last, since };
}
export const RECOVERY_TEXT = {
  run: (r) => `You trained ${r.run} days in a row. Muscles grow back stronger with rest.`,
  same: () => 'You trained your whole body yesterday, so the same muscles are still recovering.',
  week: (r) => `You trained ${r.week} times in the last 6 days, which is more than you planned.`,
};
