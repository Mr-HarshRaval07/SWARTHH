import { isDay } from '../domain/dates.js';
import { billsFromMarks } from '../domain/bills.js';
import { emptyState, VERSION } from './schema.js';

/**
 * Version 2 kept demo data and real entries in one place. Demo records are known by their ids, and everything else is the user's.
 * XP, streaks and bosses earned in the demo are left behind. The safety copy still holds all of it.
 */
export function withoutDemo(old, today) {
  const all = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string') : []), mine = (x) => !x.id.startsWith('demo-');
  const quests = all(old.quests).filter((q) => mine(q) && !(q.id === 'water' && q.schedule?.[0]?.from === old.startedDay)), expenses = all(old.expenses).filter(mine), workoutLogs = all(old.workoutLogs).filter(mine);
  const p = old.profile, demoProfile = p && p.age === 21 && p.height === 172 && p.weight === 68 && p.goal === 'muscle' && p.injuries?.join() === 'knee';
  const days = [...expenses.map((e) => e.day), ...workoutLogs.map((l) => l.day), ...quests.map((q) => q.schedule?.[0]?.from)].filter(isDay);
  return { ...emptyState(today, old.settings?.currency), settings: { ...old.settings, budget: old.settings?.budget === 900_000 ? 0 : old.settings?.budget }, startedDay: [...days, today].sort()[0],
    profile: demoProfile ? null : p, quests, expenses, workoutLogs, noSpend: old.noSpend, completions: Object.fromEntries(quests.map((q) => [q.id, old.completions?.[q.id] ?? {}])) };
}

const SYMBOLS = { '₹': 'INR', $: 'USD', '€': 'EUR', '£': 'GBP' };
/** Each entry upgrades from the version in its key to the next one. */
const STEPS = {
  // The first draft had habits, expenses and focus sessions, and no version number. Its history earns no XP.
  1(old, today) {
    const next = { ...emptyState(today, SYMBOLS[old.currency] ?? 'INR'), version: 2 };
    next.settings.budget = old.budget ?? 0;
    next.expenses = old.expenses.map((e) => ({ ...e, createdDay: e.day, corrected: false, recurring: false }));
    for (const h of old.habits) {
      const first = [...(h.done ?? []), today].sort()[0];
      next.quests.push({ id: h.id, name: h.name, type: 'habit', target: 10, archived: false, reminder: null, unit: '', schedule: [{ from: first, days: h.days }] });
      next.completions[h.id] = Object.fromEntries((h.done ?? []).map((d) => [d, { done: true }]));
    }
    return next;
  },
  // Monthly bills were marks on expenses. They become records of their own.
  2(saved, today) {
    const old = saved.demo === true ? withoutDemo(saved, today) : saved;
    const usable = (Array.isArray(old.expenses) ? old.expenses : []).filter((e) => e && isDay(e.day) && typeof (e.note ?? '') === 'string');
    return { ...old, version: 3, ...billsFromMarks(usable, today) };
  },
  // Adds goals, MIND, RESET, observed days and times of day. sanitize() fills them in empty, and nothing old changes.
  3(old) { return { ...old, version: 4 }; },
  // Adds themes, timed sessions, My Life, The Daily Code, sounds and receipts. The new number keeps older copies of the site from dropping them.
  4(old) { return { ...old, version: 5 }; },
  // Adds the to-do list. Nothing old changes.
  5(old) { return { ...old, version: 6 }; },
  // Adds breaks, easy days and the choice to hide streaks. Nothing old changes.
  6(old) { return { ...old, version: 7 }; },
  // Adds challenges. Nothing old changes.
  7(old) { return { ...old, version: 8 }; },
};

/** reason: 'newer' for data from a later version, 'space' when a safety copy doesn't fit, otherwise 'unreadable'. */
export class DataError extends Error { constructor(message, reason = 'unreadable') { super(message); this.reason = reason; } }

export function migrate(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new DataError("This isn't SWARTHH data.");
  let version = raw.version;
  if (version === undefined && Array.isArray(raw.habits) && Array.isArray(raw.expenses)) version = 1;
  if (!Number.isInteger(version) || version < 1) throw new DataError("This isn't SWARTHH data.");
  if (version > VERSION) throw new DataError('This data was saved by a newer version of SWARTHH.', 'newer');
  let data = raw;
  for (; version < VERSION; version++) {
    try { data = STEPS[version](data, today); } catch { throw new DataError("This older data couldn't be upgraded."); }
  }
  return data;
}
