import { byCategory, total } from '../domain/budgetEngine.js';
import { WEEKDAYS, addDays, weekday } from '../domain/dates.js';
import { completion, isDone, isDue, isPaused, isTimed } from '../domain/quests.js';

const span = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i));
/** Days of a break count only when the quest was done anyway. */
function keptIn(state, days) {
  return state.quests.map((quest) => { const due = days.filter((d) => isDue(quest, d) && (!isPaused(state, d) || isDone(state, quest.id, d))); return { quest, due: due.length, kept: due.filter((d) => isDone(state, quest.id, d)).length }; }).filter((r) => r.due);
}
const sum = (rows, key) => rows.reduce((t, r) => t + r[key], 0);
/** The last seven finished days against the seven before. Plain counting, with no model involved. */
export function weeklyReview(state, today) {
  const week = span(addDays(today, -7), 7), before = span(addDays(today, -14), 7), rows = keptIn(state, week), old = keptIn(state, before);
  const kept = sum(rows, 'kept'), due = sum(rows, 'due'), oldDue = sum(old, 'due'), share = due ? kept / due : null, oldShare = oldDue ? sum(old, 'kept') / oldDue : null;
  const spent = (days) => state.expenses.filter((e) => days.includes(e.day) && !e.billId), now = spent(week), then = spent(before);
  const minutes = (days) => state.quests.filter(isTimed).reduce((t, q) => t + days.reduce((s, d) => s + (completion(state, q.id, d)?.minutes ?? 0), 0), 0);
  const sorted = rows.filter((r) => r.due >= 2).sort((a, b) => b.kept / b.due - a.kept / a.due || b.due - a.due), best = sorted[0] ?? null, weakest = sorted.at(-1) ?? null;
  // A pattern needs four weeks behind it before it is mentioned.
  const month = span(addDays(today, -28), 28), byDay = WEEKDAYS.map((name, i) => { const r = keptIn(state, month.filter((d) => weekday(d) === i + 1)); return { name, due: sum(r, 'due'), share: sum(r, 'due') ? sum(r, 'kept') / sum(r, 'due') : null }; });
  const enough = state.startedDay <= month[0] && byDay.every((d) => d.due >= 4), order = [...byDay].sort((a, b) => a.share - b.share);
  return {
    kept, due, share, change: share !== null && oldShare !== null ? share - oldShare : null, best: best && best.kept ? best : null, weakest: weakest && weakest !== best && weakest.kept < weakest.due ? weakest : null,
    spent: total(now), spentBefore: total(then), top: byCategory(now)[0] ?? null, minutes: minutes(week), workouts: state.workoutLogs.filter((l) => week.includes(l.day)).length,
    pattern: enough && order[6].share - order[0].share >= 0.2 ? { low: order[0], high: order[6] } : null, notes: week.filter((d) => state.mind.notes[d]).map((day) => ({ day, ...state.mind.notes[day] })),
  };
}
