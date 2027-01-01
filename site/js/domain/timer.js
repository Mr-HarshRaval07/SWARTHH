import { dayKey, weekStart } from './dates.js';
import { elapsed, pause, resume } from './clock.js';
import { addMinutes, completion, targetOn } from './quests.js';
import { earnedOn, payTo } from './xpEngine.js';
import { updateBoss } from './bossEngine.js';

const MINUTE = 60_000;
/** Length of this session: what is left of today's target, or a full extra round once it is met. */
export function sessionMs(state, quest, day) {
  const done = completion(state, quest.id, day)?.minutes ?? 0, target = targetOn(state, quest, day);
  return (done < target ? target - done : target) * MINUTE;
}
export function startTimer(state, questId, now) {
  if (state.timer?.questId === questId) return { ...state, timer: resume(state.timer, now) };
  const next = stopTimer(state, now), quest = next.quests.find((q) => q.id === questId);
  return { ...next, timer: { questId, startedAt: now, elapsed: 0 } , ...(quest ? {} : { timer: null }) };
}
/** Ends the timer without counting anything. */
export const dropTimer = (state) => ({ ...state, timer: null });
export const pauseTimer = (state, now) => ({ ...state, timer: pause(state.timer, now) });
export function timeLeft(state, now) {
  const quest = state.quests.find((q) => q.id === state.timer.questId);
  const day = dayKey(new Date(state.timer.startedAt ?? now));
  return sessionMs(state, quest, day) - elapsed(state.timer, now);
}
/** Ends the session and credits whole minutes, never more than the session length, to the day it ended. */
export function stopTimer(state, now) {
  if (!state.timer) return state;
  const quest = state.quests.find((q) => q.id === state.timer.questId), over = Math.min(0, timeLeft(state, now));
  const day = dayKey(new Date(now + over)), minutes = Math.floor((elapsed(state.timer, now) + over) / MINUTE);
  return creditMinutes({ ...state, timer: null }, quest, day, minutes, now);
}
/** Adds minutes to a quest. Time that ended yesterday while the page was closed still belongs to yesterday, and is paid there. */
export function creditMinutes(state, quest, day, minutes, now) {
  const next = addMinutes(state, quest, day, minutes);
  if (day === dayKey(new Date(now)) || !minutes) return next;
  const paid = payTo(next, day, quest.type, earnedOn(next, day)[quest.type]);
  return weekStart(day) in paid.bosses ? updateBoss(paid, day) : paid;
}
