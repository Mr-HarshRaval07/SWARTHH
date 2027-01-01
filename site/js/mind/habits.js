import { completion, isDone, isOpen, isTimed, targetOn } from '../domain/quests.js';
import { reminderStatus } from '../domain/reminders.js';

const FOCUS = { reading: 'mind', meditation: 'mind', habit: 'routine', count: 'routine', workout: 'body' };
export const PART_TIME = { morning: '08:00', afternoon: '14:00', evening: '19:00' };
/** Minutes a quest still needs today. Plain habits are counted as five. */
export const minutesLeft = (state, q, today) => (isTimed(q) ? Math.max(1, targetOn(state, q, today) - (completion(state, q.id, today)?.minutes ?? 0)) : q.type === 'count' ? 2 : 5);

/** Suggestions for today's open habits. Workouts belong to the body engine, because health rules come first there. */
export function habitAdvice({ state, today, nowMinutes, streaks, outlooks, times }) {
  return state.quests.filter((q) => q.type !== 'workout' && !q.archived && isOpen(state, q, today) && !isDone(state, q.id, today)).map((q) => {
    const id = `habit:${q.id}`, look = outlooks.get(q.id), run = streaks.quests[q.id]?.current ?? 0, status = reminderStatus(state, q, today, nowMinutes);
    const chance = look?.chance ?? null, percent = chance === null ? null : Math.round(chance * 100);
    let score = 40, why = "It's on your plan for today.", basis = 'rule';
    let from = 'Your weekly plan.';
    if (run >= 3 && !state.settings.hideStreaks) { score += 15; why = `You've kept this ${run} times in a row.`; from = 'Your own history.'; }
    if (chance !== null && chance < 0.5) { score += 12; basis = look.status; why = look.status === 'model' ? `Days like today are often hard for this one. The estimate is about ${percent}%.` : `You usually manage this about ${percent}% of the time, so a small start helps.`; from = look.status === 'model' ? 'The habit model, trained on your own history.' : `Your average over ${look.seen} days.`; }
    if (status === 'overdue' || status === 'due') { score += 25; why = `You planned it for ${q.reminder}.`; from = 'The reminder time you set.'; basis = 'rule'; }
    if (state.person.focus && FOCUS[q.type] === state.person.focus) score += 12;
    const time = times[id] ?? q.reminder ?? (look?.part ? PART_TIME[look.part] : null);
    return { id, kind: 'habit', title: q.name, minutes: minutesLeft(state, q, today), timed: isTimed(q), why, from, basis, score, time, timeFrom: times[id] ? 'you' : q.reminder ? 'reminder' : look?.part ? 'history' : null,
      action: isTimed(q) ? { label: 'Start', do: 'timerStart', data: { id: q.id } } : q.type === 'count' ? { label: 'Add one', do: 'count', data: { id: q.id, by: 1 } } : { label: 'Done', do: 'tick', data: { id: q.id, day: today } } };
  });
}
