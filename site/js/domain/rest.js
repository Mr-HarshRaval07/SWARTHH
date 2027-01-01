import { addDays } from './dates.js';
import { completion, setCompletion, targetOn, tracksAmount } from './quests.js';

/**
 * Breaks and easy days. Both make quests kinder for a while, and neither asks or stores why.
 * A break is { id, from, to }. `to` is its last day, or null while the user doesn't know yet.
 * An easy day is a mark on that one day. quests.js works out what both mean for a quest.
 */
export const BACK = 14;
export const breakOn = (state, day) => state.pauses.find((p) => p.from <= day && (p.to === null || p.to >= day)) ?? null;
export const nextBreak = (state, today) => state.pauses.filter((p) => p.from > today).sort((a, b) => (a.from < b.from ? -1 : 1))[0] ?? null;
export const putBreak = (state, item) => ({ ...state, pauses: [...state.pauses.filter((p) => p.id !== item.id), item] });
export const dropBreak = (state, id) => ({ ...state, pauses: state.pauses.filter((p) => p.id !== id) });
/** Ends every break that covers today. The days already rested stay rested, and today counts again. */
export function endBreak(state, today) {
  const yesterday = addDays(today, -1);
  return { ...state, pauses: state.pauses.flatMap((p) => (p.from > today || (p.to !== null && p.to < today) ? [p] : p.from === today ? [] : [{ ...p, to: yesterday }])) };
}
export const isEasy = (state, day) => state.easy[day] === true;
/** Switches one day to smaller goals or back, and checks again whether what was already done is enough. Minutes and counts stay as they are. */
export function setEasy(state, day, on) {
  const { [day]: _, ...others } = state.easy;
  let next = { ...state, easy: on ? { ...others, [day]: true } : others };
  for (const q of state.quests.filter(tracksAmount)) {
    const c = completion(next, q.id, day), have = c?.minutes ?? c?.count ?? 0;
    if (c && (have >= targetOn(next, q, day)) !== c.done) next = setCompletion(next, q.id, day, { ...c, done: !c.done });
  }
  return next;
}
