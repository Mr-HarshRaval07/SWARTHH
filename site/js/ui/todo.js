import { TODO_MAX, MOST_TODOS, addTodo, dropTodos, editTodo, moveTodos, tickTodo, todosFor } from '../domain/todos.js';
import { isDay } from '../domain/dates.js';
import { newId } from '../storage/schema.js';
import { $, ICON, button, dateText, esc, plural } from './common.js';
import { openSheet } from './sheets.js';

const whenText = (day) => dateText(day, { weekday: 'short', day: 'numeric', month: 'short' });
const row = (t, note = '') => `<li class="todo"><button class="item" data-do="todoTick" data-id="${esc(t.id)}" data-k="td${esc(t.id)}" aria-pressed="${!!t.done}"><span class="tick">${ICON.tick}</span><span class="grow"><span class="name">${esc(t.text)}</span>${note ? `<br><span class="muted small">${note}</span>` : ''}</span></button><button class="link small" data-do="todoEdit" data-id="${esc(t.id)}" data-k="te${esc(t.id)}" aria-label="Edit ${esc(t.text)}">Edit</button></li>`;
export function todoCard({ state, today }) {
  const { now, left, later, done, before } = todosFor(state, today);
  return `<section class="card stack" id="todo"><div class="row"><h2>${ICON.quests} To do today</h2><span class="muted small num">${done.length ? `${done.length} done today` : ''}</span></div>
    <form data-todo novalidate><div class="addline"><input id="todo-new" data-keep maxlength="${TODO_MAX}" autocomplete="off" enterkeyhint="done" placeholder="Deep clean my room" aria-label="New to-do"><button class="btn accent">Add</button></div>
      <details id="todo-when"><summary class="small">For another day</summary><label class="field"><span>Day</span><input type="date" id="todo-day" data-keep min="${today}"></label></details></form>
    ${left.length ? `<div class="tip stack tight" id="todo-left"><p><strong>Left from before.</strong> Move to today, or let it go?</p><ul class="plain">${left.map((t) => `<li class="stack tight"><span>${esc(t.text)} <span class="muted small">${whenText(t.day)}</span></span><span class="row start wrap">${button('Move to today', 'todoMove', { data: { id: t.id }, attrs: `aria-label="Move to today: ${esc(t.text)}"` })}${button('Let it go', 'todoDrop', { data: { id: t.id }, attrs: `aria-label="Let it go: ${esc(t.text)}"` })}</span></li>`).join('')}</ul>${left.length > 1 ? `<div>${button(`Move all ${left.length} to today`, 'todoMoveAll')}</div>` : ''}</div>` : ''}
    ${now.length || done.length ? `<ul class="todos">${now.map((t) => row(t)).join('')}${done.map((t) => row(t)).join('')}</ul>` : '<p class="muted small">Things for one day only. They have no streaks or points, and nothing happens if you skip one.</p>'}
    ${later.length ? `<details id="todo-later"><summary>Coming up (${later.length})</summary><ul class="todos">${later.map((t) => row(t, whenText(t.day))).join('')}</ul></details>` : ''}
    ${before.length ? `<details id="todo-before"><summary>Finished earlier (${before.length})</summary><ul class="plain small">${before.slice(0, 20).map((t) => `<li class="row"><span class="grow">${esc(t.text)}</span><span class="muted">${whenText(t.done)}</span></li>`).join('')}</ul>${button('Clear this list', 'todoClear')}</details>` : ''}</section>`;
}
export function todoActions({ store, say, undoable, today }) {
  const one = (id) => store.state.todos.find((t) => t.id === id), leftover = () => todosFor(store.state, today()).left.map((t) => t.id);
  return {
    add() {
      const box = $('#todo-new'), when = $('#todo-day'), text = box.value.trim(), day = when.value || today();
      if (!text) { box.focus(); return say('Write what you want to do first.'); }
      if (!isDay(day) || day < today()) { when.focus(); return say('Choose today or a later day.'); }
      if (store.state.todos.length >= MOST_TODOS) return say('The list is full. Clear the finished ones first.');
      box.value = when.value = ''; $('#todo-when').open = false; box.focus();
      undoable((s) => addTodo(s, { id: newId(), text, day }), day === today() ? 'Added for today' : `Added for ${whenText(day)}`);
    },
    actions: {
      todoTick({ id }) { const t = one(id); undoable((s) => tickTodo(s, id, today()), `${t.done ? 'Not done' : 'Done'}: ${t.text}`); },
      todoMove({ id }) { undoable((s) => moveTodos(s, [id], today()), 'Moved to today'); }, todoMoveAll() { const ids = leftover(); undoable((s) => moveTodos(s, ids, today()), `${plural(ids.length, 'to-do')} moved to today`); },
      todoDrop({ id }) { undoable((s) => dropTodos(s, [id]), 'Let go'); },
      todoClear() { const ids = todosFor(store.state, today()).before.map((t) => t.id); undoable((s) => dropTodos(s, ids), 'Finished to-dos cleared'); },
      todoEdit({ id }) {
        const t = one(id), form = openSheet('Edit to-do', `<label class="field"><span>What</span><input name="text" maxlength="${TODO_MAX}" autocomplete="off" value="${esc(t.text)}"></label><label class="field"><span>Day</span><input type="date" name="day" value="${t.day}"></label>`, (data) => {
          const text = data.get('text').trim(), day = data.get('day');
          if (!text) return 'Write what you want to do.';
          if (!isDay(day) || (day < today() && day !== t.day)) return 'Choose today or a later day.';
          undoable((s) => editTodo(s, id, { text, day }), 'To-do changed');
        }, { remove: 'Delete to-do' });
        form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { $('#sheet').close(); undoable((s) => dropTodos(s, [id]), 'To-do deleted'); } });
      },
    },
  };
}
