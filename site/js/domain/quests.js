import { addDays, weekday } from './dates.js';

/** 'count' is a tally such as glasses of water. It earns the same XP as a habit. */
export const QUEST_TYPES = ['reading', 'meditation', 'workout', 'habit', 'count'];
export const isTimed = (quest) => quest.type === 'reading' || quest.type === 'meditation';

/**
 * A schedule is a list of { from, days }. Changing weekdays adds an entry instead of
 * rewriting the past, so old streaks keep the schedule they were earned on.
 * Archiving is an entry with no days.
 */
export function daysOn(quest, day) {
  let days = [];
  for (const entry of quest.schedule) if (entry.from <= day) days = entry.days;
  return days;
}
export const isDue = (quest, day) => daysOn(quest, day).includes(weekday(day));
/** Breaks and easy days live in the state, so these three need it. See rest.js. */
export const isPaused = (state, day) => (state.pauses ?? []).some((p) => p.from <= day && (p.to === null || p.to >= day));
/** Whether a quest is waiting to be done that day. On a break nothing is, but whatever gets done anyway still counts. */
export const isOpen = (state, quest, day) => isDue(quest, day) && !isPaused(state, day);
export const tracksAmount = (quest) => isTimed(quest) || quest.type === 'count';
/** Food and water goals stay whole on a low day, because that is when they matter most. */
const WHOLE = ['water', 'protein'];
/** The goal for one day. An easy day asks for about a quarter of the minutes, or half of a count. */
export function targetOn(state, quest, day) {
  if (state.easy?.[day] !== true || WHOLE.includes(quest.id)) return quest.target;
  return isTimed(quest) ? Math.min(quest.target, Math.max(2, Math.ceil(quest.target / 4))) : quest.type === 'count' ? Math.ceil(quest.target / 2) : quest.target;
}
export const createdDay = (quest) => quest.schedule[0].from;
export const reschedule = (quest, days, today) => ({
  ...quest, schedule: [...quest.schedule.filter((e) => e.from < today), { from: today, days }],
});

/** Archiving remembers the weekdays separately, because a quest made and archived on one day has no older entry to go back to. */
export const archive = (quest, today) => ({ ...reschedule(quest, [], today), archived: true, resumeDays: daysOn(quest, today) });
const oldDays = (quest) => (quest.resumeDays?.length ? quest.resumeDays : quest.schedule.findLast((e) => e.days.length)?.days ?? null);
/** False only for quests archived by early versions on the day they were made. Their weekdays were never saved. */
export const knowsDays = (quest) => oldDays(quest) !== null;
export const restore = (quest, today) => ({ ...reschedule(quest, oldDays(quest) ?? [1, 2, 3, 4, 5, 6, 7], today), archived: false, resumeDays: null });

export const completion = (state, questId, day) => state.completions[questId]?.[day] ?? null;
export const isDone = (state, questId, day) => completion(state, questId, day)?.done === true;
export function setCompletion(state, questId, day, value) {
  const { [day]: _, ...rest } = state.completions[questId] ?? {};
  return { ...state, completions: { ...state.completions, [questId]: value ? { ...rest, [day]: value } : rest } };
}
/** Notes the time of day on everything that was just completed for today. Past days ticked from memory get no time, because it isn't known. */
export function stampTimes(before, after, today, minutes) {
  if (before.completions === after.completions) return after;
  let completions = after.completions;
  for (const [id, days] of Object.entries(after.completions)) {
    const c = days[today];
    if (c?.done && c.at === undefined && days !== before.completions[id]) completions = { ...completions, [id]: { ...days, [today]: { ...c, at: before.completions[id]?.[today]?.at ?? minutes } } };
  }
  return completions === after.completions ? after : { ...after, completions };
}
/** Adds timed minutes. The quest counts as done once its own target is reached. */
export function addMinutes(state, quest, day, minutes) {
  const total = (completion(state, quest.id, day)?.minutes ?? 0) + minutes;
  return total > 0 ? setCompletion(state, quest.id, day, { minutes: total, done: total >= targetOn(state, quest, day) }) : state;
}

export function addCount(state, quest, day, by) {
  const count = Math.max(0, (completion(state, quest.id, day)?.count ?? 0) + by);
  return setCompletion(state, quest.id, day, count ? { count, done: count >= targetOn(state, quest, day) } : null);
}

const SURPRISES = [
  'Take a 10-minute walk without your phone', 'Clear one messy surface', 'Have some water with a meal, if that suits you',
  'Message someone you have been meaning to thank', "Skip one small thing you don't need this evening", 'Put your phone in another room for one hour',
  'Do the task you have been avoiding for 5 minutes', 'Write down three things that went well', 'Get ready for tomorrow before dinner',
  'Eat one meal with no screen', 'Unsubscribe from three emails', 'Go to bed 30 minutes earlier tonight',
];
/** The same day always gives the same surprise, on every device. */
export function surpriseFor(day) {
  let hash = 7;
  for (const c of day) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return SURPRISES[hash % SURPRISES.length];
}
export const lastDays = (today, n) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
