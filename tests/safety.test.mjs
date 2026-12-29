import test from 'node:test';
import assert from 'node:assert/strict';
import { TODAY, expense, memory, quest, state } from './helpers.mjs';
import { LocalStorageAdapter } from '../site/js/storage/adapters.js';
import { createStore } from '../site/js/storage/store.js';
import { addMinutes, isDone, setCompletion } from '../site/js/domain/quests.js';
import { totalXp } from '../site/js/domain/xpEngine.js';

globalThis.addEventListener ??= () => {};
const open = async (data, disk = memory(data === undefined ? undefined : typeof data === 'string' ? data : JSON.stringify(data))) => {
  const store = createStore({ adapter: new LocalStorageAdapter(disk), today: () => TODAY });
  await store.open(); return { store, disk };
};
const without = (id) => (s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) });
const edit = (id, amount) => (s) => ({ ...s, expenses: s.expenses.map((e) => (e.id === id ? { ...e, amount } : e)) });
const ids = (store) => store.state.expenses.map((e) => e.id);

test('undo reverses one action and keeps everything done after it', async () => {
  const { store } = await open(state({ quests: [quest('a')], expenses: [expense('1', TODAY, 100), expense('2', TODAY, 200)] }));
  const removed = store.act(without('1'), 'delete');
  store.update((s) => setCompletion(s, 'a', TODAY, { done: true }));
  store.act((s) => ({ ...s, expenses: [...s.expenses, expense('3', TODAY, 300)] }), 'add');
  store.update((s) => ({ ...s, settings: { ...s.settings, theme: 'dark' } }));
  assert.equal(store.undo(removed), null);
  assert.deepEqual(ids(store), ['1', '2', '3']); assert.ok(isDone(store.state, 'a', TODAY)); assert.equal(store.state.settings.theme, 'dark'); assert.equal(totalXp(store.state), 10);
});
test('edits undo in order, a stale undo is refused, and nothing changes when it is', async () => {
  const { store } = await open(state({ expenses: [expense('1', TODAY, 100)] }));
  const first = store.act(edit('1', 200), 'first'), second = store.act(edit('1', 300), 'second');
  const before = store.state;
  assert.match(store.undo(first), /changed again/); assert.equal(store.state, before);
  assert.equal(store.undo(second), null); assert.equal(store.undo(first), null); assert.equal(store.state.expenses[0].amount, 100);
  assert.match(store.undo(first), /any more/);
});
test('undo refuses when newer entries depend on what it would remove', async () => {
  const { store } = await open(state());
  const added = store.act((s) => ({ ...s, quests: [quest('n')] }), 'new quest');
  store.update((s) => setCompletion(s, 'n', TODAY, { done: true }));
  assert.match(store.undo(added), /Newer entries/); assert.ok(isDone(store.state, 'n', TODAY));
});
test('undoing a stopped timer keeps minutes added later by refusing', async () => {
  const q = quest('r', { type: 'reading' }), { store } = await open(state({ quests: [q] }));
  const stop = store.act((s) => addMinutes(s, q, TODAY, 5), 'stop');
  store.update((s) => addMinutes(s, q, TODAY, 3));
  assert.ok(store.undo(stop)); assert.equal(store.state.completions.r[TODAY].minutes, 8);
});
test('undo still works after the page reloads data from another tab', async () => {
  const { store, disk } = await open(state({ quests: [quest('a')], expenses: [expense('1', TODAY, 100)] }));
  const removed = store.act(without('1'), 'delete'), other = (await open(undefined, disk)).store;
  await other.update((s) => setCompletion(s, 'a', TODAY, { done: true }));
  assert.equal(store.undo(removed), null); assert.deepEqual(ids(store), ['1']); assert.ok(isDone(store.state, 'a', TODAY));
});
test('newer data survives every normal action', async () => {
  const raw = '{"version":99,"x":1}', { store, disk } = await open(raw);
  assert.equal(store.locked.reason, 'newer');
  await store.update((s) => ({ ...s, startedDay: '2020-01-01' })); assert.equal(store.act(() => state(), 'x'), null);
  await store.replace(state()); store.undo({ changes: [] }); assert.equal(disk.m.get('kept'), raw);
  await store.recover(null);
  assert.equal(store.locked, null); assert.ok(store.copies().some((c) => store.copyText(c.id) === raw));
});
test('newer data written by another tab locks this one', async () => {
  const { store, disk } = await open(state());
  disk.m.set('kept', '{"version":99}'); await store.update((s) => s);
  assert.equal(store.locked.reason, 'newer'); assert.equal(disk.m.get('kept'), '{"version":99}');
});
test('nothing is replaced when there is no room for a safety copy', async () => {
  const { store, disk } = await open(state({ expenses: [expense('1', TODAY, 100)] }));
  const saved = disk.m.get('kept'); disk.room = 10;
  assert.throws(() => store.replace(state(), 'before-start-fresh'), /no room/); assert.equal(disk.m.get('kept'), saved); assert.deepEqual(ids(store), ['1']);
  const newer = await open(undefined, Object.assign(memory('{"version":99}'), { room: 5 }));
  assert.throws(() => newer.store.recover(null), /no room/); assert.equal(newer.disk.m.get('kept'), '{"version":99}');
});
test('safety copies are kept until deleted, without duplicates, and old ones are still listed', async () => {
  const { store, disk } = await open(state({ expenses: [expense('1', TODAY, 100)] }));
  disk.m.set('kept-unreadable', '{x');
  await store.replace(state(), 'before-restore'); assert.equal(store.copies().length, 2);
  await store.replace(JSON.parse(store.copyText(store.copies()[0].id)), 'before-restore'); assert.equal(store.copies().length, 2);
  store.removeCopy('kept'); assert.ok(disk.m.has('kept')); store.removeCopy('kept-unreadable'); assert.equal(store.copies().length, 1);
});
test('a safety copy is made whatever kind of thing the user wrote or chose', async () => {
  const empty = state();
  for (const [name, part] of Object.entries({ lessons: { code: { ...empty.code, done: { 'on-time': TODAY } } }, favourites: { code: { ...empty.code, faves: ['on-time'] } }, notes: { mind: { ...empty.mind, notes: { [TODAY]: { good: 'Sun', hard: '', next: '' } } } }, kit: { reset: { ...empty.reset, kit: ['zen'] } }, messages: { reset: { ...empty.reset, messages: [{ id: 'm1', text: 'Hi' }] } } })) {
    const { store } = await open(state(part)); await store.replace(state(), 'before-start-fresh'); assert.equal(store.copies().length, 1, name);
  }
});
test('undo refuses to remove a goal that saved time belongs to', async () => {
  const { store } = await open(state()), goal = { id: 'g1', name: 'Exam', focus: 'mind', start: TODAY, due: null, minutes: 20, stages: [], closed: null };
  const added = store.act((s) => ({ ...s, goals: [goal] }), 'Goal added');
  store.update((s) => ({ ...s, sessions: [{ id: 's1', kind: 'study', title: 'Study', day: TODAY, minutes: 20, planned: null, distance: null, goalId: 'g1', questId: null }] }));
  assert.match(store.undo(added), /depend on that/); assert.equal(store.state.goals.length, 1);
});
