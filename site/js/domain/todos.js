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
