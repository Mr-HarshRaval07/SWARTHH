import { emptyState, VERSION } from './schema.js';

const SYMBOLS = { '₹': 'INR', $: 'USD', '€': 'EUR', '£': 'GBP' };
/** Each entry upgrades from the version in its key to the next one. */
const STEPS = {
  // The first draft had habits, expenses and focus sessions, and no version number. Its history earns no XP.
  1(old, today) {
    const next = emptyState(today, SYMBOLS[old.currency] ?? 'INR');
    next.settings.budget = old.budget ?? 0;
    next.expenses = old.expenses.map((e) => ({ ...e, createdDay: e.day, corrected: false, recurring: false }));
    for (const h of old.habits) {
      const first = [...(h.done ?? []), today].sort()[0];
      next.quests.push({ id: h.id, name: h.name, type: 'habit', target: 10, archived: false, reminder: null, unit: '', schedule: [{ from: first, days: h.days }] });
      next.completions[h.id] = Object.fromEntries((h.done ?? []).map((d) => [d, { done: true }]));
    }
    return next;
  },
};

export class DataError extends Error {}

export function migrate(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new DataError("This isn't Riseward data.");
  let version = raw.version;
  if (version === undefined && Array.isArray(raw.habits) && Array.isArray(raw.expenses)) version = 1;
  if (!Number.isInteger(version) || version < 1) throw new DataError("This isn't Riseward data.");
  if (version > VERSION) throw new DataError('This data comes from a newer version of Riseward. Reload the page to update, then try again.');
  let data = raw;
  for (; version < VERSION; version++) {
    try { data = STEPS[version](data, today); } catch { throw new DataError("This older data couldn't be upgraded."); }
  }
  return data;
}
