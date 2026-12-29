import { addDays, toDate } from '../domain/dates.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  today: svg('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'),
  train: svg('M3 12h18M6 7v10M9 5v14M15 5v14M18 7v10'),
  quests: svg('M4 7l2 2 3-4M4 16l2 2 3-4M13 7h7M13 16h7'),
  money: svg('M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3M16 13.5h.01'),
  profile: svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0'),
  flame: '<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.500 1-4 2.500-5.500.3 1.500 1 2.300 1.800 2.500C10 8 10 5 12 2z"/></svg>',
  tick: svg('M5 12.5l4.5 4.5L19 7.5'), back: svg('M15 5l-7 7 7 7'), next: svg('M9 5l7 7-7 7'),
};
/** Each part of life has one colour, used everywhere it appears. */
export const TINT = { workout: 'strength', reading: 'mind', meditation: 'calm', habit: 'habit', count: 'habit' };
export const LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z" fill="#fbbf24" stroke="none"/><path d="M13 33h7v-7h7v-7h8" stroke="#1e1b4b" stroke-width="5"/></svg>';
export const dateText = (day, opts) => toDate(day).toLocaleDateString('en-GB', opts);
export const dayText = (day, today) => (day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : dateText(day, { weekday: 'short', day: 'numeric', month: 'short' }));
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/** Says where a prediction came from. Shown next to every one. */
const SOURCES = { model: 'Trained on your data', average: 'Simple average', insufficient: 'Not enough data yet' };
export const badge = (status) => `<span class="badge ${status}">${SOURCES[status]}</span>`;
export const button = (label, action, { data = {}, cls = '', key = '', attrs = '' } = {}) =>
  `<button type="button" class="btn ${cls}" data-do="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${key ? `data-k="${esc(key)}"` : ''} ${attrs}>${label}</button>`;
export const chips = (name, options, chosen, type = 'radio') => `<div class="chips">${Object.entries(options).map(([v, label]) =>
  `<label><input type="${type}" name="${name}" value="${esc(v)}" ${[chosen].flat().includes(v) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div>`;
/** Recomputes only when an input changes. State is immutable, so comparing references is enough. */
export function memo(fn) {
  let args = [], value;
  return (...next) => { if (next.length !== args.length || next.some((a, i) => a !== args[i])) { value = fn(...next); args = next; } return value; };
}
