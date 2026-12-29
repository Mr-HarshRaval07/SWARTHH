import { addDays, weekDays, weekStart } from './dates.js';
import { isDue } from './quests.js';
import { XP, payTo } from './xpEngine.js';

export const BOSS_SHARE = 0.7;
export const MIN_BOSS_HP = 50;
const NAMES = ['The Snooze King', 'Doomscroll', 'Captain Tomorrow', 'The Impulse Imp', 'Excusaurus', 'Lord Lazybones', 'The Couch Kraken', 'Sir Skips-a-lot'];

/** XP the scheduled quests are worth on a day, after daily caps. Budget and surprise XP are extra, so they are left out. */
export function plannedXp(state, day) {
  const due = state.quests.filter((q) => isDue(q, day));
  const minutes = (type) => due.filter((q) => q.type === type).reduce((t, q) => t + q.target, 0);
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

export function damageLog(state, monday) {
  const end = addDays(monday, 6);
  return state.ledger.filter((e) => e.source !== 'boss' && e.day >= monday && e.day <= end);
}
export const damage = (state, monday) => Math.max(0, damageLog(state, monday).reduce((t, e) => t + e.xp, 0));

/** HP follows plan changes until the first hit, then locks, so dropping quests can't weaken a boss mid-fight. */
export function updateBoss(state, day) {
  const monday = weekStart(day), known = state.bosses[monday], dealt = damage(state, monday);
  let next = state;
  if (!known?.locked) {
    const boss = { hp: bossHp(state, monday), locked: dealt > 0 };
    if (known?.hp !== boss.hp || known?.locked !== boss.locked) next = { ...state, bosses: { ...state.bosses, [monday]: boss } };
  }
  return payTo(next, day, 'boss', dealt >= next.bosses[monday].hp ? XP.boss : 0, monday);
}

export function bossView(state, day) {
  const monday = weekStart(day), boss = state.bosses[monday] ?? { hp: bossHp(state, monday) }, dealt = damage(state, monday);
  const perDay = weekDays(monday).map((d) => ({ day: d, xp: Math.max(0, damageLog(state, monday).filter((e) => e.day === d).reduce((t, e) => t + e.xp, 0)) }));
  let n = 0;
  for (const c of monday) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { monday, name: NAMES[n % NAMES.length], hp: boss.hp, dealt, left: Math.max(0, boss.hp - dealt), defeated: dealt >= boss.hp, perDay };
}
