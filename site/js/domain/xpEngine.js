import { completion } from './quests.js';
import { ticksOn } from './challenges.js';

export const XP = { workout: 40, readingPerMinute: 1, readingCap: 30, meditationPerMinute: 2, meditationCap: 20, habit: 10, habitsPerDay: 3, budget: 10, surprise: 20, boss: 100 };
export const DAILY_MAX = XP.workout + XP.readingCap + XP.meditationCap + XP.habit * XP.habitsPerDay + XP.budget + XP.surprise;
export const RANKS = [['E', 1], ['D', 10], ['C', 20], ['B', 35], ['A', 50], ['S', 70]].map(([rank, level]) => ({ rank, level, xp: xpForLevel(level) }));
export const STATS = { Strength: 'workout', Mind: 'reading', Calm: 'meditation', Wealth: 'budget' };

/** Total XP needed to reach a level, where L to L+1 costs 100 + 10 x (L - 1). */
export function xpForLevel(level) { const n = level - 1; return 100 * n + 5 * n * (n - 1); }
export function levelFor(xp) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}
export const rankFor = (level) => RANKS.findLast((r) => level >= r.level).rank;
export function progress(state) {
  const xp = totalXp(state), level = levelFor(xp), floor = xpForLevel(level), next = xpForLevel(level + 1);
  return { xp, level, rank: rankFor(level), into: xp - floor, needed: next - floor, nextRank: RANKS.find((r) => r.level > level) ?? null };
}
const add = (entries) => entries.reduce((t, e) => t + e.xp, 0);
export const totalXp = (state) => Math.max(0, add(state.ledger));
export const xpOn = (state, day, source) => add(state.ledger.filter((e) => e.day === day && (!source || e.source === source)));
export function stats(state) {
  return Object.fromEntries(Object.entries(STATS).map(([name, source]) =>
    [name, Math.floor(Math.max(0, add(state.ledger.filter((e) => e.source === source))) / 10)]));
}

/** How many of the day's habit rewards are used. */
export function habitRewards(state, day) {
  const done = state.quests.filter((q) => (q.type === 'habit' || q.type === 'count') && completion(state, q.id, day)?.done).length + ticksOn(state, day), earned = Math.min(XP.habitsPerDay, done);
  return { done, earned, left: XP.habitsPerDay - earned };
}
/** What the facts recorded for a day are worth, after caps. Budget and boss XP have their own rules. */
export function earnedOn(state, day) {
  let reading = 0, meditation = 0, habits = ticksOn(state, day);
  for (const quest of state.quests) {
    const c = completion(state, quest.id, day);
    if (!c) continue;
    if (quest.type === 'reading') reading += c.minutes ?? 0;
    else if (quest.type === 'meditation') meditation += c.minutes ?? 0;
    else if ((quest.type === 'habit' || quest.type === 'count') && c.done) habits++;
  }
  return {
    workout: state.workoutLogs.some((w) => w.day === day) ? XP.workout : 0,
    reading: Math.min(XP.readingCap, reading * XP.readingPerMinute),
    meditation: Math.min(XP.meditationCap, meditation * XP.meditationPerMinute),
    habit: Math.min(XP.habitsPerDay, habits) * XP.habit,
    surprise: state.surprises[day] ? XP.surprise : 0,
  };
}

/** Appends only the difference between what a source is worth and what was already paid. Safe to repeat. */
export function payTo(state, day, source, target, ref = day) {
  const paid = state.ledger.filter((e) => e.source === source && e.ref === ref);
  const xp = target - add(paid);
  if (xp === 0) return state;
  return { ...state, ledger: [...state.ledger, { id: `${source}:${ref}:${paid.length}`, day, source, ref, xp }] };
}
/** Only ever called for the current day, which is what closes history at midnight. */
export function payDay(state, day) {
  return Object.entries(earnedOn(state, day)).reduce((s, [source, xp]) => payTo(s, day, source, xp), state);
}
