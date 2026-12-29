import { weekStart } from './dates.js';
import { payDay } from './xpEngine.js';
import { updateBoss } from './bossEngine.js';
import { settleBudgetDays } from './budgetEngine.js';

/** Brings XP, budget verdicts and the boss in line with what was recorded. Run after every change and at midnight; repeating it changes nothing. */
export function advance(state, today) {
  let next = settleBudgetDays(state, today);
  // Budget XP for a Sunday arrives on Monday and may be the final hit on last week's boss.
  const settled = next.ledger.slice(state.ledger.length).map((e) => e.day).filter((d) => weekStart(d) !== weekStart(today));
  for (const day of new Set(settled)) next = updateBoss(next, day);
  return updateBoss(payDay(next, today), today);
}
