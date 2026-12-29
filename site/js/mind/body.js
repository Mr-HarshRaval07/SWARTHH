import { EXERCISES } from '../data/exercises.js';
import { RECOVERY_TEXT, recovery } from '../domain/healthEngine.js';
import { isDone, isDue } from '../domain/quests.js';
import { nextWorkout } from '../domain/workoutFilter.js';

const MINUTES = 35;
/** Health rules decide first: rest advice replaces a workout, and a workout with nothing suitable is never suggested. */
export function bodyAdvice({ state, today, times }) {
  if (!state.profile) return [];
  const planned = state.quests.find((q) => q.type === 'workout' && !q.archived && isDue(q, today) && !isDone(state, q.id, today)), now = recovery(state, today), id = 'workout';
  if (now.status === 'done' || (!planned && !state.workout)) return [];
  if (now.status === 'rest' && !state.workout) return [{ id: 'rest', kind: 'body', title: 'Take it easy today', minutes: 0, why: RECOVERY_TEXT[now.reason](now), from: 'Your workout history and a fixed recovery rule.', basis: 'rule', score: 55, time: null, action: { label: 'See training', do: 'go', data: { to: 'train' } } }];
  const next = state.workout ?? nextWorkout(EXERCISES, state.profile, state.workoutLogs.length);
  if (!next.plan.length) return [];
  return [{ id, kind: 'body', title: state.workout ? 'Finish your open workout' : `Do your workout: ${next.title.toLowerCase()}`, minutes: MINUTES, timed: true, basis: 'rule', time: times[id] ?? planned?.reminder ?? null, timeFrom: times[id] ? 'you' : planned?.reminder ? 'reminder' : null,
    why: state.workout ? 'You already started it.' : now.since ? `It's been ${now.since === 1 ? 'a day' : `${now.since} days`} since your last workout, so you've had time to recover.` : 'It is on your plan, and it would be your first one.',
    from: `Your plan and workout history.${state.profile.injuries.length ? ' Exercises that load your painful areas are left out.' : ''} Stop if anything hurts.`,
    score: 50 + (state.person.focus === 'body' ? 12 : 0) + (state.workout ? 20 : 0), action: { label: state.workout ? 'Continue' : 'Open', do: 'go', data: { to: 'train' } } }];
}
