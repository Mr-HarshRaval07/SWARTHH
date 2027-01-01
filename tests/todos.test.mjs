import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTodo, dropTodos, moveTodos, tickTodo, todosFor } from '../site/js/domain/todos.js';
import { advance } from '../site/js/domain/game.js';
import { changesBetween, reverse } from '../site/js/domain/undo.js';
import { migrate } from '../site/js/storage/migrations.js';
import { emptyState, hasData, sanitize } from '../site/js/storage/schema.js';
import { KNOWLEDGE } from '../site/js/data/knowledge.js';
import { EFFECTS, NOTES } from '../site/js/audio/effects.js';

const DAY = '2027-01-10', make = (...list) => list.reduce((s, [id, day, done]) => { const next = addTodo(s, { id, text: ` ${id} `, day }); return done ? tickTodo(next, id, done) : next; }, emptyState(DAY));
test('to-dos are sorted into today, left over, coming up and finished', () => {
  const v = todosFor(make(['a', DAY], ['b', '2027-01-08'], ['c', '2027-01-12'], ['d', '2027-01-09', DAY], ['e', '2027-01-05', '2027-01-05']), DAY), ids = (x) => x.map((t) => t.id).join();
  assert.deepEqual([ids(v.now), ids(v.left), ids(v.later), ids(v.done), ids(v.before)], ['a', 'b', 'c', 'd', 'e']); assert.equal(v.now[0].text, 'a');
});
test('to-dos earn no XP, hurt no boss, and each change can be undone alone', () => {
  const start = make(['a', DAY], ['b', '2027-01-08']), done = tickTodo(start, 'a', DAY); assert.deepEqual(advance(done, DAY).ledger, []);
  const later = moveTodos(done, ['b'], DAY), back = reverse(later, changesBetween(start, done)).state; assert.equal(back.todos[0].done, null); assert.equal(back.todos[1].day, DAY, 'the newer change stays');
  const gone = dropTodos(start, ['a']); assert.deepEqual(reverse(gone, changesBetween(start, gone)).state.todos, start.todos);
});
test('data from version 5 gets an empty list and loses nothing, and broken to-dos are dropped', () => {
  const { todos, ...old } = emptyState(DAY); old.version = 5; old.life = [{ id: 'about', kind: 'about', text: 'me' }]; const next = sanitize(migrate(old, DAY), DAY);
  assert.equal(next.version, 7); assert.deepEqual(next.todos, []); assert.deepEqual(next.life, old.life); assert.equal(next.settings.askTick, false); assert.equal(next.settings.gameSound, null);
  const mixed = sanitize({ ...make(['ok', DAY]), todos: [{ id: 'ok', text: 'ok', day: DAY, done: 'never' }, { id: 'x', text: '', day: DAY }, { id: 'y', text: 'y', day: 'soon' }, null] }, DAY); assert.deepEqual(mixed.todos, [{ id: 'ok', text: 'ok', day: DAY, done: null }]); assert.ok(hasData(mixed));
});
test('every answer in Good to know is short and its sources are secure links', () => {
  for (const [id, [name, list]] of Object.entries(KNOWLEDGE)) { assert.ok(name && list.length >= 4, id); for (const t of list) { assert.ok(t.ask.endsWith('?'), t.ask); assert.ok(t.say.length > 30 && t.say.length < 340, t.ask); if (t.source) assert.match(t.source[1], /^https:\/\//); } }
});
test('no game sound is longer than four seconds or too loud by itself', () => {
  for (const [name, play] of Object.entries(EFFECTS)) { let end = 0, loud = 0; const note = (at, { last, loud: l }) => { end = Math.max(end, at + last); loud = Math.max(loud, l); }; play({ tone: note, puff: note }, 0, 1); assert.ok(end > 0 && end <= 4, `${name} ${end}`); assert.ok(loud <= 0.5, name); }
  assert.equal(NOTES.length, 10);
});
