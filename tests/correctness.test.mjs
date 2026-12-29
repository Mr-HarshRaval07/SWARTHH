import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, TODAY, bill, done, expense, memory, quest, state } from './helpers.mjs';
import { editable, parseAmount, readAmount } from '../site/js/domain/budgetEngine.js';
import { billsFromMarks, billsIn, pendingBills, stopBill, unlink } from '../site/js/domain/bills.js';
import { habitsAtRisk, risksToday, trainHabits, unusualExpenses, WINDOW } from '../site/js/domain/mlModels.js';
import { recheckWorkout } from '../site/js/domain/workoutFilter.js';
import { advance } from '../site/js/domain/game.js';
import { addDays } from '../site/js/domain/dates.js';
import { setCompletion } from '../site/js/domain/quests.js';
import { EXERCISES } from '../site/js/data/exercises.js';
import { LocalStorageAdapter } from '../site/js/storage/adapters.js';
import { createStore } from '../site/js/storage/store.js';

globalThis.addEventListener ??= () => {};
test('B4: amounts are read the way they were meant, or not at all', () => {
  const cases = {
    'en-IN': { '12,50': 1250, '12.50': 1250, '1,250.50': 125050, '1.250,50': 125050, '1,25,000': 12500000, '1,250': 125000, '1,25': 125, '₹ 99': 9900, '.5': 50, '12.': 1200, '1.250': null, '1.2.3': null, '12,34,5': null, '1,250.505': null, '0,250': null, '1e5': null, '-5': null, 0: null },
    'de-DE': { '12,50': 1250, '12.50': 1250, '1.250,50': 125050, '1.250': 125000, '1.250.000': 125000000, '1,250': null, '1 250,50 €': 125050 },
    'fr-FR': { '12,50': 1250, '1\u202f250,50': 125050, '1,250': null, '1.250': null },
  };
  for (const [locale, list] of Object.entries(cases)) for (const [text, minor] of Object.entries(list)) assert.equal(parseAmount(text, locale), minor, `${text} in ${locale}`);
  assert.equal(readAmount('1,250', 'de-DE').unclear, true); assert.ok(!readAmount('abc').unclear);
  for (const locale of Object.keys(cases)) for (const minor of [1, 1250, 125000, 100050, 99999999]) assert.equal(parseAmount(editable(minor), locale), minor);
});

const rent = (id, day, note = 'Rent') => expense(id, day, 500000, { billId: 'rent', note, category: 'Bills' });
test('B7: renaming, missing months and same-named bills all keep the right bill', () => {
  const renamed = state({ bills: [bill('rent', 3, 500000, { name: 'Rent' })], expenses: [rent('1', '2026-11-03'), rent('2', '2026-12-03', 'Rent Dec')] });
  assert.equal(pendingBills(renamed, '2026-12').length, 0); assert.equal(pendingBills(renamed, '2027-01').length, 1);
  const skipped = { ...renamed, expenses: [rent('1', '2026-11-03')] };
  for (const month of ['2026-12', '2027-01', '2027-06']) assert.equal(pendingBills(skipped, month).length, 1, month);
  const two = state({ bills: [bill('a', 3, 500, { name: 'Bills' }), bill('b', 5, 900, { name: 'Bills' })], expenses: [expense('1', '2026-12-03', 500, { billId: 'a' })] });
  assert.deepEqual(pendingBills(two, '2026-12').map((b) => b.billId), ['b']);
});
test('B7: skipping, stopping and unlinking affect only that bill', () => {
  const s = state({ bills: [bill('a', 3, 500, { skipped: ['2026-12'] }), bill('b', 31, 900)], expenses: [expense('1', '2026-11-05', 500, { billId: 'a' }), expense('2', '2026-11-30', 900, { billId: 'b' })] });
  assert.deepEqual(billsIn(s, '2026-12').map((b) => [b.bill.id, b.status, b.due]), [['a', 'skipped', '2026-12-03'], ['b', 'due', '2026-12-31']]);
  assert.equal(billsIn(s, '2027-01')[0].status, 'due'); assert.equal(billsIn(s, '2027-02')[1].due, '2027-02-28');
  const stopped = stopBill(s, 'b', '2026-12');
  assert.deepEqual(billsIn(stopped, '2026-12').map((b) => b.bill.id), ['a']); assert.equal(billsIn(stopped, '2026-11').length, 2);
  assert.equal(unlink(s, '1').bills.length, 1); assert.equal(unlink({ ...s, expenses: [...s.expenses, expense('3', TODAY, 1, { billId: 'a' })] }, '1').bills.length, 2);
});
test('B7: version 2 marks become bills without losing or merging anything', () => {
  const mark = (id, day, note, amount = 100, recurring = true) => { const { billId, ...e } = expense(id, day, amount, { note }); return { ...e, recurring }; };
  const { bills, expenses } = billsFromMarks([mark('1', '2026-11-03', 'Rent'), mark('2', '2026-12-03', 'rent '), mark('3', '2026-11-05', ''), mark('4', '2026-11-06', '', 900), mark('5', '2026-08-01', 'Old gym'), mark('6', '2026-11-09', 'Paper'), mark('7', '2026-12-09', 'Paper', 100, false), mark('8', '2026-12-10', 'Lunch', 50, false)], TODAY);
  const of = (id) => expenses.find((e) => e.id === id).billId;
  assert.equal(bills.length, 5); assert.equal(of('1'), of('2')); assert.notEqual(of('3'), of('4')); assert.equal(of('8'), null);
  const until = (id) => bills.find((b) => b.id === of(id)).until;
  assert.deepEqual([until('1'), until('3'), until('5'), until('6')], [null, null, '2026-08', '2026-11']); assert.equal(expenses.length, 8);
});

const workout = (...ids) => ({ day: TODAY, title: 'Full body', swaps: [], sets: [], plan: ids.map((exerciseId) => ({ exerciseId, sets: 3, reps: '8', rest: 60 })) });
const profile = { goal: 'muscle', experience: 'beginner', place: 'gym', injuries: ['knee', 'lower_back'], equipment: [], daysPerWeek: 3, age: null, height: null, weight: null };
const unsuitable = (w, injuries) => w.plan.filter((p) => EXERCISES.find((x) => x.id === p.exerciseId).stresses.some((j) => injuries.includes(j)));
test('B3: reporting knee and lower back pain takes those exercises out of an open workout', () => {
  const open = { ...workout('chair_squat', 'wall_or_incline_push_up', 'glute_bridge', 'dumbbell_row', 'front_plank'), sets: [{ exerciseId: 'chair_squat', reps: 10, weight: 0 }] };
  const logs = [{ id: 'w', day: '2026-12-01', title: 'x', sets: [{ exerciseId: 'chair_squat', reps: 9, weight: 0 }] }];
  const next = advance(state({ profile, workout: open, workoutLogs: logs }), TODAY);
  assert.equal(unsuitable(next.workout, profile.injuries).length, 0);
  assert.deepEqual(next.workout.swaps.map((s) => s.out).sort(), ['chair_squat', 'dumbbell_row', 'front_plank']);
  assert.deepEqual(next.workout.sets, open.sets); assert.equal(next.workoutLogs, logs); assert.equal(advance(next, TODAY).workout, next.workout);
});
test('B3: every injury clears every exercise; with nothing left the plan is empty and says why', () => {
  const everything = workout(...EXERCISES.map((x) => x.id)), all = [...new Set(EXERCISES.flatMap((x) => x.stresses))];
  for (const injury of all) assert.equal(unsuitable(recheckWorkout(everything, EXERCISES, { ...profile, injuries: [injury] }), [injury]).length, 0, injury);
  const none = recheckWorkout(workout('push_up', 'front_plank'), EXERCISES, { ...profile, injuries: all });
  assert.equal(none.plan.length, 0); assert.ok(none.swaps.every((s) => s.in === null));
});

test('B2: training ignores today and anything older than 120 days', () => {
  const from = addDays(TODAY, -500), days = Array.from({ length: 500 }, (_, i) => addDays(from, i)), kept = (d) => (Number(d.slice(8)) * 7) % 10 < 7;
  const quests = [quest('a', { schedule: [{ from, days: ALL }] }), quest('b', { schedule: [{ from, days: ALL }] })];
  const s = state({ quests, completions: { a: done(...days.filter(kept)), b: done(...days.filter((d) => !kept(d))) } }), base = trainHabits(s, TODAY);
  assert.ok(base.samples <= 2 * WINDOW);
  assert.deepEqual(trainHabits(setCompletion(s, 'a', TODAY, { done: true }), TODAY), base);
  assert.deepEqual(trainHabits(setCompletion(s, 'a', addDays(TODAY, -200), { done: true }), TODAY), base);
  assert.deepEqual(risksToday(JSON.parse(JSON.stringify(base)), s, TODAY), habitsAtRisk(s, TODAY).risks);
});
test('B2: the faster unusual-expense check finds the same things as a plain one', () => {
  let r = 11; const random = () => (r = (r * 16807) % 2147483647) / 2147483647, mid = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const list = Array.from({ length: 300 }, (_, i) => expense(`e${i}`, addDays('2026-01-01', i), Math.round(1000 + random() * 500) * (random() > 0.95 ? 5 : 1), { category: ['Food', 'Fun', 'Study'][i % 3] }));
  const { status, flags } = unusualExpenses(list);
  assert.equal(status, 'model');
  const plain = list.filter((e) => { const others = list.filter((x) => x !== e && x.category === e.category).map((x) => x.amount), usual = mid(others), spread = Math.max(mid(others.map((a) => Math.abs(a - usual))), usual * 0.1); return (0.6745 * (e.amount - usual)) / spread > 3.5 && e.amount > usual * 1.5; }).map((e) => e.id);
  assert.ok(plain.length > 3); assert.deepEqual([...flags.keys()].sort(), plain.sort());
});
test('a version 2 store upgrades, keeps a copy of the original and keeps its totals', async () => {
  const { billId, ...e } = expense('1', '2026-12-03', 38000, { note: 'Rent', category: 'Bills' }), old = state({ version: 2, expenses: [{ ...e, recurring: true }], quests: [quest('a')], ledger: [{ id: 'habit:2026-12-01:0', day: '2026-12-01', source: 'habit', ref: '2026-12-01', xp: 10 }] });
  delete old.bills;
  const raw = JSON.stringify(old), disk = memory(raw), store = createStore({ adapter: new LocalStorageAdapter(disk), today: () => TODAY });
  assert.equal(await store.open(), null);
  assert.equal(store.state.version, 3); assert.equal(store.state.bills[0].name, 'Rent'); assert.equal(store.state.expenses[0].billId, store.state.bills[0].id); assert.deepEqual(store.state.ledger, old.ledger);
  assert.equal(store.copyText(store.copies()[0].id), raw);
  const full = Object.assign(memory(raw), { room: 5 }), blocked = createStore({ adapter: new LocalStorageAdapter(full), today: () => TODAY });
  assert.equal((await blocked.open()).reason, 'space'); assert.equal(full.m.get('kept'), raw);
});
