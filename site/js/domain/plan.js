import { bmi } from './healthEngine.js';
import { dose, filterExercises, nextWorkout, recheckWorkout, split } from './workoutFilter.js';

/**
 * Builds a starting plan from the answers a person gave, and runs the plan they edited.
 * These are fixed rules, not a model, and every choice comes with a reason the user can read.
 * BMI only ever makes the start gentler. It never adds work, and it is used for adults only.
 */
export const EASY_START = 6;
const EXPERIENCE = { new: 'beginner', back: 'beginner', some: 'beginner', regular: 'intermediate', years: 'advanced' };
export const experienceFrom = (history) => EXPERIENCE[history] ?? 'beginner';
/** Weekdays that leave the most rest between sessions. */
export const WORKOUT_DAYS = { 1: [3], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };

/** The profile the plan is really built from, and why it differs from what was typed. */
export function starter(profile, finished) {
  const p = { ...profile }, why = [], b = bmi(profile), young = profile.age !== null && profile.age !== undefined && profile.age < 20;
  let mostSets = Infinity;
  if (p.goal === 'fat_loss' && (young || b.range === 'below')) {
    p.goal = 'active';
    why.push(young ? 'You are under 20, so this plan builds fitness instead of aiming at weight loss.' : 'Your BMI is below the usual adult range, so this plan builds fitness instead of aiming at weight loss. A doctor or dietitian can help you further.');
  }
  const newish = ['new', 'back'].includes(profile.history), heavy = b.range === 'well-above';
  if ((newish || profile.caution || heavy) && finished < EASY_START) {
    p.experience = 'beginner'; mostSets = 2;
    why.push(`Your first ${EASY_START} workouts are short and simple${profile.history === 'back' ? ', because you are coming back after a break' : profile.history === 'new' ? ', so your joints can get used to it' : ', to go easy on your joints'}.`);
  } else if (profile.caution) { p.experience = 'beginner'; why.push('Only the simplest exercises are used, because a doctor told you to be careful.'); }
  if (p.goal === 'fat_loss' && ['above', 'well-above'].includes(b.range)) why.push('A daily walk at a pace where you can still talk helps as much as these workouts.');
  return { profile: p, mostSets, why };
}
/** About 40 seconds of work for each set, the rest after it, and a minute to get ready. */
export const minutesOf = (plan) => Math.round(plan.reduce((t, x) => t + (x.sets * (40 + x.rest)) / 60 + 1, 0));
function fitTime(plan, minutes) {
  let out = plan;
  if (!minutes) return out;
  while (out.length > 2 && minutesOf(out) > minutes) out = out.slice(0, -1);
  // Still too long with two exercises: fewer sets.
  while (minutesOf(out) > minutes && out.some((x) => x.sets > 1)) out = out.map((x) => ({ ...x, sets: Math.max(1, x.sets - 1) }));
  return out;
}
const placeOf = (profile, i, week) => (profile.place !== 'hybrid' ? profile.place : (i + week) % 2 ? 'home' : 'gym');
function suggestedDay(catalog, profile, finished, at) {
  const { profile: p, mostSets } = starter(profile, finished), next = nextWorkout(catalog, { ...p, place: at }, finished);
  return { title: next.title, place: at, missing: next.missing, items: fitTime(next.plan.map((x) => ({ ...x, sets: Math.min(x.sets, mostSets) })), profile.sessionMinutes) };
}
/** One suggested week. Hybrid plans take turns between the gym and home. */
export function suggestedWeek(catalog, profile, finished) {
  const n = profile.daysPerWeek, week = Math.floor(finished / n);
  return Array.from({ length: n }, (_, i) => ({ id: `d${i}`, ...suggestedDay(catalog, profile, week * n + i, placeOf(profile, i, week)) }));
}
export function whyPlan(profile, finished) {
  const { profile: p, why } = starter(profile, finished), days = split(p.daysPerWeek);
  return [
    days.length === 1 ? `With ${p.daysPerWeek} ${p.daysPerWeek === 1 ? 'day' : 'days'} a week, every workout trains the whole body.` : `With ${p.daysPerWeek} days a week, the work is split into ${days.map((d) => d.title.toLowerCase()).join(', ')}, so muscles get rest.`,
    { muscle: 'Medium sets of 8–12 reps suit building muscle.', strength: 'Fewer, heavier reps suit strength, once your technique is steady.', fat_loss: 'More reps and shorter rests keep you moving.', active: 'Two easy sets of each exercise are enough to stay active.' }[p.goal],
    profile.place === 'hybrid' && 'Gym and home days take turns, and you can switch any day.', profile.sessionMinutes && `Each workout fits into about ${profile.sessionMinutes} minutes.`, ...why,
  ].filter(Boolean);
}
export const weekOf = (catalog, state) => state.routine?.days ?? suggestedWeek(catalog, state.profile, state.workoutLogs.length);

/**
 * The next session: { id, title, place, plan, swaps, missing }.
 * `at` is where the user is today, when that differs from the plan.
 * Painful areas are checked again every time, also in a plan the user wrote.
 */
export function nextSession(catalog, state, at = null) {
  const { profile, routine } = state, finished = state.workoutLogs.length;
  if (!routine) {
    const week = suggestedWeek(catalog, profile, finished), day = week[finished % week.length], use = at && at !== day.place ? { id: day.id, ...suggestedDay(catalog, profile, finished, at) } : day;
    return { id: use.id, title: use.title, place: use.place, plan: use.items, swaps: [], missing: use.missing };
  }
  const day = routine.days[finished % routine.days.length], place = at ?? day.place, p = { ...starter(profile, finished).profile, place };
  let plan = day.items;
  if (place === 'home' && day.place !== 'home') {
    const { allowed } = filterExercises(catalog, { ...p, experience: 'advanced', injuries: [] }), used = new Set(plan.map((x) => x.exerciseId));
    plan = plan.flatMap((item) => {
      const x = catalog.find((c) => c.id === item.exerciseId);
      if (!x || allowed.includes(x)) return [item];
      const other = filterExercises(catalog, p).allowed.find((c) => c.pattern === x.pattern && !used.has(c.id));
      if (other) used.add(other.id);
      return other ? [{ exerciseId: other.id, ...dose(other, p), sets: item.sets }] : [];
    });
  }
  const checked = recheckWorkout({ plan, swaps: [] }, catalog, p);
  return { id: day.id, title: day.title, place, plan: checked.plan, swaps: checked.swaps, missing: [] };
}
