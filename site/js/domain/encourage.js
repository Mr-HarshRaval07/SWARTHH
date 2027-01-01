import { addDays, daysBetween, monthOf } from './dates.js';
import { ticksOn } from './challenges.js';
import { isDone, isDue, isOpen } from './quests.js';

/** Good news worked out from the user's own records. Nothing here is stored, nothing is compared with other people, and nothing scolds. */
const WORDS = {
  time: ['Ten minutes count. Pick one thing and start small.', 'You do not need a free afternoon, only a first step.', 'Short and done is better than long and later.'],
  energy: ['Low energy today? The easy version still counts.', 'Start sitting down if you like. Starting is the hard part.', 'Rest is part of the plan, too.'],
  bored: ['Try it in a new place today, or with a song you love.', 'Same habit, new twist. What would make it fun?', 'Turn it into a race against your favourite song.'],
  unsure: ['You do not need the whole plan. The next step is enough.', 'Pick the easiest thing on the list. You can adjust later.', 'Nobody starts knowing how. You learn it by doing.'],
  none: ['Whatever today looks like, one small step is yours.', 'Future you is already grateful.', 'Slow progress still moves you forward.', 'You showed up. That is the first win.'],
};
export function winsToday(state, today) {
  const due = state.quests.filter((q) => isOpen(state, q, today)), done = state.quests.filter((q) => isDue(q, today) && isDone(state, q.id, today)), minutes = state.quests.reduce((t, q) => t + (state.completions[q.id]?.[today]?.minutes ?? 0), 0);
  const stages = state.goals.reduce((t, g) => t + g.stages.filter((s) => s.done === today).length, 0), count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  return [done.length && (done.length === due.length && due.length > 1 ? `All ${due.length} quests done` : count(done.length, 'quest') + ' done'), minutes && `${count(minutes, 'focused minute')}`, state.workoutLogs.some((l) => l.day === today) && 'Workout finished',
    stages && `${count(stages, 'goal stage')} finished`, state.surprises[today] === true && 'Surprise quest done', ticksOn(state, today) > 0 && `${count(ticksOn(state, today), 'challenge')} done for today`].filter(Boolean);
}
/** The same words all day, and different ones tomorrow. */
export function cheer(state, today) {
  const list = WORDS[state.person.barrier] ?? WORDS.none, before = Object.keys(state.seen).filter((d) => d < today).sort().at(-1);
  if (before && daysBetween(before, today) >= 4) return 'Welcome back. Nothing is lost, and today is a good day to continue.';
  return list[Math.abs(daysBetween('2026-01-01', today)) % list.length];
}
/** One good moment the user wrote down before, for a happier start. Changes daily. */
export function goodMemory(state, today) {
  const good = Object.entries(state.mind.notes).filter(([d, n]) => d < today && n.good).sort();
  if (!good.length) return null;
  const [day, note] = good[Math.abs(daysBetween('2026-01-01', today)) % good.length];
  return { day, text: note.good };
}
/** The heaviest set so far, or the most reps where no weight is used. */
export function isBest(state, set) {
  const earlier = [...state.workoutLogs.flatMap((l) => l.sets), ...(state.workout?.sets ?? [])].filter((s) => s.exerciseId === set.exerciseId);
  return earlier.length > 0 && earlier.every((s) => set.weight > s.weight || (set.weight === s.weight && set.reps > s.reps));
}
export const workoutsThisMonth = (state, today) => state.workoutLogs.filter((l) => monthOf(l.day) === monthOf(today)).length;

/** [id, name, how far, goal]. All positive, all from facts that exist already. */
export function milestones(state, streaks) {
  const workouts = state.workoutLogs.length, best = Math.max(0, ...Object.values(streaks.quests).map((s) => s.best)), days = Object.keys(state.seen).sort();
  let minutes = 0; for (const done of Object.values(state.completions)) for (const c of Object.values(done)) minutes += c.minutes ?? 0;
  const stages = state.goals.reduce((t, g) => t + g.stages.filter((s) => s.done).length, 0), kept = Object.values(state.budgetDays).filter((d) => d.kept).length;
  const back = days.some((d, i) => i && daysBetween(days[i - 1], d) >= 7);
  return [['workout-1', 'First workout', workouts, 1], ['workout-10', '10 workouts', workouts, 10], ['workout-50', '50 workouts', workouts, 50], ['run-7', '7 times in a row', best, 7], ['run-30', '30 times in a row', best, 30],
    ['focus-100', '100 focused minutes', minutes, 100], ['focus-1000', '1,000 focused minutes', minutes, 1000], ['stage-1', 'First goal stage', stages, 1], ['stage-10', '10 goal stages', stages, 10], ['money-7', '7 days within budget', kept, 7], ['money-30', '30 days within budget', kept, 30],
    ['back', 'Came back after a break', back ? 1 : 0, 1]].map(([id, name, have, need]) => ({ id, name, have: Math.min(have, need), need, earned: have >= need }));
}
