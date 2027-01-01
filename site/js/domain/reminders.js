import { isDone, isOpen } from './quests.js';

export const OVERDUE_AFTER = 60;
const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
/** 'done', 'later', 'due' for the first hour after its time, then 'overdue'. Quests without a time are 'open'. */
export function reminderStatus(state, quest, day, nowMinutes) {
  if (isDone(state, quest.id, day)) return 'done';
  if (!quest.reminder) return 'open';
  const late = nowMinutes - minutes(quest.reminder);
  return late < 0 ? 'later' : late < OVERDUE_AFTER ? 'due' : 'overdue';
}
/** Quests needing attention now, longest waiting first. */
export function waiting(state, day, nowMinutes) {
  return state.quests.filter((q) => isOpen(state, q, day)).map((quest) => ({ quest, status: reminderStatus(state, quest, day, nowMinutes) }))
    .filter((r) => r.status === 'due' || r.status === 'overdue').sort((a, b) => (a.quest.reminder < b.quest.reminder ? -1 : 1));
}
