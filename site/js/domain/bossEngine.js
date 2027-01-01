import { addDays, weekDays, weekStart } from './dates.js';
import { isDue, isPaused, targetOn } from './quests.js';
import { XP, payTo } from './xpEngine.js';

export const BOSS_SHARE = 0.7;
export const MIN_BOSS_HP = 50;
const NAMES = ['The Snooze King', 'Doomscroll', 'Captain Tomorrow', 'The Impulse Imp', 'Excusaurus', 'Lord Lazybones', 'The Couch Kraken', 'Sir Skips-a-lot'];

/** XP the scheduled quests are worth on a day, after daily caps. Budget and surprise XP are extra, so they are left out. Breaks are handled in hpOn(). */
export function plannedXp(state, day) {
  const due = state.quests.filter((q) => isDue(q, day));
  const minutes = (type) => due.filter((q) => q.type === type).reduce((t, q) => t + targetOn(state, q, day), 0);
  return (due.some((q) => q.type === 'workout') ? XP.workout : 0)
    + Math.min(XP.readingCap, minutes('reading') * XP.readingPerMinute)
    + Math.min(XP.meditationCap, minutes('meditation') * XP.meditationPerMinute)
    + Math.min(XP.habitsPerDay, due.filter((q) => q.type === 'habit' || q.type === 'count').length) * XP.habit;
}

/** HP is 70% of the week's CAPPED planned quest XP. Uncapped XP could never be earned, so it would make bosses unbeatable. */
export function bossHp(state, monday) {
  const total = weekDays(monday).filter((d) => d >= state.startedDay).reduce((t, d) => t + plannedXp(state, d), 0);
  return Math.max(MIN_BOSS_HP, Math.round(total * BOSS_SHARE));
}

/**
 * What the boss's health comes to on a day. Every finished day of a break takes that day's share off it, so nobody loses a fight by being ill.
 * Today counts only on Sunday, the last chance. Otherwise starting a break could win at once, and ending it could take the win back.
 * At least one day's share always stays.
 */
export function hpOn(state, monday, day, full) {
  const plan = weekDays(monday).filter((d) => d >= state.startedDay).map((d) => [d, plannedXp(state, d)]), total = plan.reduce((t, [, xp]) => t + xp, 0);
  const rested = plan.reduce((t, [d, xp]) => t + ((d < day || d === addDays(monday, 6)) && d <= day && isPaused(state, d) ? xp : 0), 0);
  return total && rested ? Math.max(1, Math.round(full * Math.max(1 / 7, 1 - rested / total))) : full;
}

export function damageLog(state, monday) {
  const end = addDays(monday, 6);
  return state.ledger.filter((e) => e.source !== 'boss' && e.day >= monday && e.day <= end);
}
export const damage = (state, monday) => Math.max(0, damageLog(state, monday).reduce((t, e) => t + e.xp, 0));

const firstHit = (state, monday) => damageLog(state, monday).reduce((first, e) => (e.xp > 0 && e.day < first ? e.day : first), addDays(monday, 7));
/**
 * HP follows the quest plan until the end of the first day with a hit, then locks. That leaves a whole day to set quests up,
 * so an early tick can't fix it too low, and after that dropping quests can't weaken a boss mid-fight. A beaten boss stays beaten.
 */
export function updateBoss(state, day) {
  const monday = weekStart(day), known = state.bosses[monday], dealt = damage(state, monday);
  let next = state;
  if (!known?.locked) {
    const hp = bossHp(state, monday), boss = { hp, locked: dealt > 0 && (firstHit(state, monday) < day || dealt >= hpOn(state, monday, day, hp)) };
    if (known?.hp !== boss.hp || known?.locked !== boss.locked) next = { ...state, bosses: { ...state.bosses, [monday]: boss } };
  }
  return payTo(next, day, 'boss', dealt >= hpOn(next, monday, day, next.bosses[monday].hp) ? XP.boss : 0, monday);
}

export function bossView(state, day) {
  const monday = weekStart(day), boss = state.bosses[monday] ?? { hp: bossHp(state, monday) }, hp = hpOn(state, monday, day, boss.hp), dealt = damage(state, monday);
  const perDay = weekDays(monday).map((d) => ({ day: d, xp: Math.max(0, damageLog(state, monday).filter((e) => e.day === d).reduce((t, e) => t + e.xp, 0)) }));
  let n = 0;
  for (const c of monday) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { monday, name: NAMES[n % NAMES.length], hp, locked: boss.locked === true, dealt, left: Math.max(0, hp - dealt), defeated: dealt >= hp, perDay };
}
