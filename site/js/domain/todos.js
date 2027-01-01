import { addDays } from './dates.js';

/**
 * One-time tasks for a day, kept apart from quests on purpose: no streaks, no XP, no boss damage and no penalties.
 * A to-do is { id, text, day, done }, where `done` is the day it was ticked, or null.
 */
export const TODO_MAX = 120, MOST_TODOS = 2000;
export const addTodo = (state, { id, text, day }) => ({ ...state, todos: [...state.todos, { id, text: text.trim().slice(0, TODO_MAX), day, done: null }] });
const change = (state, ids, fix) => ({ ...state, todos: state.todos.map((t) => (ids.includes(t.id) ? { ...t, ...fix(t) } : t)) });
export const tickTodo = (state, id, today) => change(state, [id], (t) => ({ done: t.done ? null : today }));
export const moveTodos = (state, ids, day) => change(state, ids, () => ({ day }));
export const editTodo = (state, id, { text, day }) => change(state, [id], () => ({ text: text.trim().slice(0, TODO_MAX), day }));
export const dropTodos = (state, ids) => ({ ...state, todos: state.todos.filter((t) => !ids.includes(t.id)) });
/** What belongs on the card. Something finished today counts today, whichever day it was planned for. */
export function todosFor(state, today) {
  const open = state.todos.filter((t) => !t.done), by = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
  return { now: open.filter((t) => t.day === today), left: open.filter((t) => t.day < today).sort(by), later: open.filter((t) => t.day > today).sort(by),
    done: state.todos.filter((t) => t.done === today), before: state.todos.filter((t) => t.done && t.done !== today).sort((a, b) => by(b, a)) };
}
/** From eight in the evening until four at night, "tomorrow" is what comes after sleep. */
const LATE = { from: 1200, until: 240 };
export const isLate = (minutes) => minutes >= LATE.from || minutes < LATE.until;
/** The day after the next sleep. Past midnight that is still the same date. */
export const afterSleep = (today, minutes) => (minutes < LATE.until ? today : addDays(today, 1));
/** One line is one thing. Marks such as "-" or "1." in front are left out. */
export const linesOf = (text) => text.split('\n').map((x) => x.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
