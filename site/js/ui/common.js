import { addDays, toDate } from '../domain/dates.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** A name for a control that is still the same after a redraw, so keyboard focus can return to it. */
export function keyOf(el) {
  if (!el || el === document.body) return null;
  if (el.dataset.k || el.id) return el.dataset.k || el.id;
  if (el.name) return `${el.name}=${el.value}`;
  if (el.dataset.setting || el.dataset.code) return el.dataset.setting ?? el.dataset.code;
  if (el.dataset.do) return JSON.stringify(el.dataset);
  return el.tagName === 'H1' ? 'h1' : el.getAttribute('href');
}
/** Puts the focus back on the control with this name. False when it isn't there any more. */
export function refocus(key, root = document) {
  const el = key && [...root.querySelectorAll('[data-k], [id], a, button, input, select, textarea, summary, h1')].find((x) => keyOf(x) === key);
  if (el?.tagName === 'H1') el.tabIndex = -1;
  el?.focus({ preventScroll: true });
  return !!el;
}
/** The message line moves into an open dialog, so it can be seen and heard there. It has to leave before the dialog is refilled. */
let line = null;
export const freeToast = (dialog) => { line ??= document.querySelector('#toast'); if (line && (dialog.contains(line) || !line.isConnected)) document.body.append(line); };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  today: svg('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'),
  train: svg('M3 12h18M6 7v10M9 5v14M15 5v14M18 7v10'),
  quests: svg('M4 7l2 2 3-4M4 16l2 2 3-4M13 7h7M13 16h7'),
  money: svg('M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l11-3v3M16 13.5h.01'),
  profile: svg('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0'),
  flame: '<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.500 1-4 2.500-5.500.3 1.500 1 2.300 1.800 2.500C10 8 10 5 12 2z"/></svg>',
  goals: svg('M6 21V4M6 5c4-3 8 2 13-1v9c-5 3-9-2-13 1'),
  get challenges() { return this.people; },
  reset: svg('M12 20c-4 0-8-2-9.500-6 2-.6 4 0 5.500 1C7 11 9 7 12 4c3 3 5 7 4 11 1.500-1 3.500-1.600 5.500-1C20 18 16 20 12 20zM8 15c1 2.500 2.500 4 4 5M16 15c-1 2.500-2.500 4-4 5'),
  mind: svg('M12 5a3 3 0 0 0-5.500-1A3 3 0 0 0 4 8a3 3 0 0 0-1 5 3 3 0 0 0 3 5 3 3 0 0 0 6 1zM12 5a3 3 0 0 1 5.500-1A3 3 0 0 1 20 8a3 3 0 0 1 1 5 3 3 0 0 1-3 5 3 3 0 0 1-6 1zM12 5v14M7.500 10c1.500 0 2 1 2 2M16.500 10c-1.500 0-2 1-2 2'),
  heart: svg('M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15 12 20 12 20z'), play: svg('M9 6.500v11l9-5.500z'), clock: svg('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2'),
  life: svg('M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.600A4 4 0 0 1 19 10c0 5.500-7 10-7 10zM9 11.500h2l1-2 1.500 4 1-2H17'), code: svg('M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6'), sit: svg('M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 9c-2 0-3 2-3 5l-5 3c3 2 13 2 16 0l-5-3c0-3-1-5-3-5z'), run: svg('M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.500 2M9.500 2h5'), sound: svg('M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11'), star2: svg('M12 4l2 5 5 .5-4 3.500 1.200 5L12 15.500 7.800 18 9 13 5 9.500l5-.5z'),
  sun: svg('M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5'), moon: svg('M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z'),
  chart: svg('M4 20h16M7 17v-5M12 17V7M17 17v-8'), arrow: svg('M5 12h13M13 6l6 6-6 6'), star: svg('M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z'),
  home: svg('M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5h4v5'), walk: svg('M13 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM12.500 8l-1.500 6 3 3 1 4M11 14l-1.500 3.500L7 21M12.500 8L9 10l-1 3M12.500 8l2 3 3 1'), people: svg('M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800'),
  bulb: svg('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0 0 12 3z'), bell: svg('M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4'),
  tick: svg('M5 12.5l4.5 4.5L19 7.5'), back: svg('M15 5l-7 7 7 7'), next: svg('M9 5l7 7-7 7'),
};
/** Each part of life has one colour, used everywhere it appears. */
export const TINT = { workout: 'strength', reading: 'mind', meditation: 'calm', habit: 'habit', count: 'habit' };
/** Months are always written as words, so a date can't be misread. The setting only chooses what comes first. */
let order = 'en-GB';
export const setDateOrder = (dates) => { order = dates === 'month' ? 'en-US' : 'en-GB'; };
export const dateText = (day, opts) => toDate(day).toLocaleDateString(order, opts);
export const dayText = (day, today) => (day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : dateText(day, { weekday: 'short', day: 'numeric', month: 'short' }));
/** Week days are stored short. Sentences use the whole word. */
const LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
export const longDay = (name) => LONG[name] ?? name;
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
/** Previews keep their own colours, so every look can be compared before choosing. */
const SWATCH = { basic: ['#fbeadb', '#f7b32b', '#1f1b33'], honey: ['#fff5d9', '#eeb422', '#4a3312'], ocean: ['#cfe4f0', '#5cb8e4', '#0f3a54'], rose: ['#fbe9e4', '#e8937c', '#4d2630'], sage: ['#eaf1e4', '#92c27d', '#24402f'], lavender: ['#f0ebfa', '#b69ee8', '#3a2c66'] };
export const looks = (names, chosen) => `<fieldset data-setting="palette"><legend>Theme</legend><div class="looks">${Object.entries(names).map(([id, name]) => `<label><input type="radio" name="palette" value="${id}" ${id === chosen ? 'checked' : ''}><span style="--a:${SWATCH[id][0]};--b:${SWATCH[id][1]};--c:${SWATCH[id][2]}"><i></i>${name}</span></label>`).join('')}</div></fieldset>`;
/** Recomputes only when an input changes. State is immutable, so comparing references is enough. */
export function memo(fn) {
  let args = [], value;
  return (...next) => { if (next.length !== args.length || next.some((a, i) => a !== args[i])) { value = fn(...next); args = next; } return value; };
}
