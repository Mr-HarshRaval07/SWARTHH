import { isDay } from '../domain/dates.js';
import { billsFromMarks } from '../domain/bills.js';
import { emptyState, VERSION } from './schema.js';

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
  2(old, today) {
    const usable = (Array.isArray(old.expenses) ? old.expenses : []).filter((e) => e && isDay(e.day) && typeof (e.note ?? '') === 'string');
    return { ...old, version: 3, ...billsFromMarks(usable, today) };
  },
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
