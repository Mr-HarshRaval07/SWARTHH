import { EXERCISES } from '../data/exercises.js';
import { recheckWorkout } from './workoutFilter.js';
import { weekStart } from './dates.js';
import { payDay } from './xpEngine.js';
import { updateBoss } from './bossEngine.js';
import { settleBudgetDays } from './budgetEngine.js';

/** Brings XP, budget verdicts and the boss in line with what was recorded. Run after every change and at midnight; repeating it changes nothing. */
export function advance(state, today) {
  // However the injuries were changed, an open workout has to respect them.
  const workout = recheckWorkout(state.workout, EXERCISES, state.profile);
  let next = settleBudgetDays(workout === state.workout ? state : { ...state, workout }, today);
  // Budget XP for a Sunday arrives on Monday and may be the final hit on last week's boss.
  const settled = next.ledger.slice(state.ledger.length).map((e) => e.day).filter((d) => weekStart(d) !== weekStart(today));
  for (const day of new Set(settled)) next = updateBoss(next, day);
  return updateBoss(payDay(next, today), today);
}
