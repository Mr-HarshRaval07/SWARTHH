import { emptyState } from '../site/js/storage/schema.js';
export const TODAY = '2026-12-30'; // a Wednesday
export const ALL = [1, 2, 3, 4, 5, 6, 7];
export const quest = (id, extra = {}) => ({ id, name: id, type: 'habit', target: 10, unit: '', reminder: null, archived: false, schedule: [{ from: '2026-12-01', days: ALL }], ...extra });
export const expense = (id, day, amount, extra = {}) => ({ id, day, createdDay: day, amount, category: 'Food', note: '', corrected: false, billId: null, ...extra });
export const state = (extra = {}, from = '2026-12-01') => ({ ...emptyState(from), ...extra });
export const done = (...days) => Object.fromEntries(days.map((d) => [d, { done: true }]));
export function memory(text) {
  const m = new Map(text === undefined ? [] : [['kept', text]]);
  return { m, room: Infinity, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (v.length > this.room) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null };
}
export const bill = (id, day, amount, extra = {}) => ({ id, name: id, category: 'Bills', amount, day, from: '2026-11', until: null, skipped: [], ...extra });
