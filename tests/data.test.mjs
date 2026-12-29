import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, TODAY, done, expense, quest, state } from './helpers.mjs';
import { EXERCISES } from '../site/js/data/exercises.js';
import { demoState } from '../site/js/data/demo.js';
import { filterExercises, nextWorkout } from '../site/js/domain/workoutFilter.js';
import { categoryModel, forecastMonth, habitsAtRisk, suggestCategory, unusualExpenses } from '../site/js/domain/mlModels.js';
import { fold, toCsv, toIcs } from '../site/js/domain/exporters.js';
import { addDays } from '../site/js/domain/dates.js';
import { OPTIONS, sanitize } from '../site/js/storage/schema.js';
import { DataError, migrate } from '../site/js/storage/migrations.js';
import { FirestoreAdapter, LocalStorageAdapter } from '../site/js/storage/adapters.js';
import { createStore } from '../site/js/storage/store.js';

const profile = { goal: 'muscle', experience: 'advanced', place: 'gym', injuries: [], equipment: [], daysPerWeek: 3 };
test('no planned exercise ever stresses a listed injury', () => {
  for (const injury of Object.keys(OPTIONS.injuries)) for (const daysPerWeek of [1, 4, 6]) for (let n = 0; n < 12; n++) {
    for (const p of nextWorkout(EXERCISES, { ...profile, injuries: [injury], daysPerWeek }, n).plan) assert.ok(!EXERCISES.find((x) => x.id === p.exerciseId).stresses.includes(injury), `${injury}: ${p.exerciseId}`);
  }
  const hidden = filterExercises(EXERCISES, { ...profile, injuries: ['knee'] }).injury;
  assert.ok(hidden.length > 5 && hidden.every((h) => h.joints.includes('knee')));
  assert.equal(nextWorkout(EXERCISES, { ...profile, injuries: Object.keys(OPTIONS.injuries) }, 0).plan.length, 0);
});
test('equipment and experience are respected', () => {
  const home = filterExercises(EXERCISES, { ...profile, place: 'home', experience: 'beginner' }).allowed;
  assert.ok(home.length && home.every((x) => !x.gymOnly && !x.equipment.length && x.level === 'beginner'));
});
test('catalog entries are complete and link to https sources', () => {
  assert.equal(new Set(EXERCISES.map((x) => x.id)).size, EXERCISES.length);
  for (const x of EXERCISES) { assert.ok(x.steps.length >= 3 && x.stresses.every((j) => j in OPTIONS.injuries) && x.equipment.every((e) => e in OPTIONS.equipment), x.id); assert.match(x.source.url, /^https:\/\//); assert.match(x.lastVerified, /^\d{4}-\d\d-\d\d$/); }
  assert.ok(new Set(EXERCISES.map((x) => new URL(x.source.url).hostname)).size >= 5);
});

const notes = { Food: ['lunch thali', 'chai samosa'], Transport: ['bus ticket', 'metro card'], Study: ['notebook pens'] };
const labelled = (n) => Array.from({ length: n }, (_, i) => { const c = Object.keys(notes)[i % 3]; return expense(`e${i}`, addDays('2026-10-01', i), 1000, { category: c, note: notes[c][i % notes[c].length] }); });
test('category: needs 30, then learns, and falls back to Other when unsure', () => {
  const few = categoryModel(labelled(29));
  assert.equal(few.status, 'insufficient'); assert.equal(suggestCategory(few, 'bus'), null);
  const m = categoryModel(labelled(60));
  assert.equal(m.status, 'model'); assert.equal(suggestCategory(m, 'Metro CARD').category, 'Transport');
  assert.deepEqual(suggestCategory(m, 'zebra'), { status: 'model', category: 'Other', sure: false });
});
test('category: falls back when it cannot beat the most common guess', () => {
  const m = categoryModel(Array.from({ length: 40 }, (_, i) => expense(`e${i}`, addDays('2026-10-01', i), 100, { note: `word${String.fromCharCode(97 + i % 26)}${String.fromCharCode(97 + i / 26)}` })));
  assert.equal(m.status, 'average'); assert.equal(suggestCategory(m, 'anything').status, 'average');
});
test('forecast: all three states, and a model only when it wins', () => {
  const spend = (days, f) => state({ expenses: Array.from({ length: days }, (_, i) => { const d = addDays(TODAY, i - days); return expense(`e${i}`, d, f(d, i)); }) });
  assert.equal(forecastMonth(spend(3, () => 100), TODAY).status, 'insufficient');
  assert.equal(forecastMonth(spend(10, () => 100), TODAY).reason, 'learning');
  assert.equal(forecastMonth(spend(40, () => 10000), TODAY).status, 'average');
  const early = forecastMonth(spend(75, (d) => (Number(d.slice(8)) <= 5 ? 90000 : 5000)), TODAY);
  assert.equal(early.status, 'model'); assert.ok(early.improvement > 0);
});
test('unusual: flags a real outlier, not steady prices', () => {
  const list = Array.from({ length: 40 }, (_, i) => expense(`e${i}`, addDays('2026-10-01', i), [900, 1000, 1100, 1050][i % 4]));
  assert.equal(unusualExpenses(list.slice(0, 29)).status, 'insufficient'); assert.equal(unusualExpenses(list).flags.size, 0);
  assert.deepEqual([...unusualExpenses([...list, expense('big', '2026-12-01', 9000)]).flags.keys()], ['big']);
});
test('habit risk: insufficient, then never a model unless it beats the average', () => {
  assert.equal(habitsAtRisk(state({ quests: [quest('a', { schedule: [{ from: '2026-12-25', days: ALL }] })] }), TODAY).status, 'insufficient');
  const from = '2026-10-01', days = Array.from({ length: 90 }, (_, i) => addDays(from, i)), a = quest('a', { schedule: [{ from, days: ALL }] });
  const perfect = habitsAtRisk(state({ quests: [a], completions: { a: done(...days) } }), TODAY);
  assert.equal(perfect.status, 'average'); assert.equal(perfect.risks.length, 0);
  const weekends = habitsAtRisk(state({ quests: [a], completions: { a: done(...days.filter((d) => ![0, 6].includes(new Date(`${d}T12:00`).getDay()))) } }), '2026-12-26');
  assert.equal(weekends.status, 'model'); assert.equal(weekends.risks.length, 1);
});

test('.ics: weekly rule, alarm, escaping, CRLF and byte-safe folding', () => {
  const ics = toIcs([quest('a', { name: 'Read, then; rest', reminder: '07:30', schedule: [{ from: '2026-12-01', days: [1, 5] }] }), quest('b')], TODAY, new Date(Date.UTC(2026, 11, 30, 1, 2, 3)));
  for (const line of ['DTSTART:20270101T073000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,FR', 'SUMMARY:Read\\, then\\; rest', 'DTSTAMP:20261230T010203Z', 'BEGIN:VALARM']) assert.ok(ics.includes(`${line}\r\n`), line);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1); assert.ok(!/[^\r]\n/.test(ics));
  const long = `SUMMARY:${'ध्यान करें '.repeat(20)}`, folded = fold(long);
  assert.ok(folded.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)); assert.equal(folded.replaceAll('\r\n ', ''), long);
});
test('CSV: quoting, order and formula safety', () => {
  const rows = toCsv([expense('b', '2026-12-02', 12050, { note: 'Tea, "large"', billId: 'b' }), expense('a', '2026-12-01', 100, { note: '=HYPERLINK("x")' })], 'INR').split('\r\n');
  assert.equal(rows[0], '\ufeffDate,Amount,Currency,Category,Note,Monthly bill');
  assert.equal(rows[1], '2026-12-01,1.00,INR,Food,"\'=HYPERLINK(""x"")",no'); assert.equal(rows[2], '2026-12-02,120.50,INR,Food,"Tea, ""large""",yes');
});

const memory = (text) => { const m = new Map(text === undefined ? [] : [['kept', text]]); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null }; };
globalThis.addEventListener ??= () => {};
const open = async (text) => { const disk = memory(text), store = createStore({ adapter: new LocalStorageAdapter(disk), today: () => TODAY }); return { disk, store, problem: await store.open() }; };
test('demo data passes validation unchanged and repeats exactly', () => {
  const demo = demoState(TODAY, 'INR');
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(demo)), TODAY), demo); assert.deepEqual(demoState(TODAY, 'INR'), demo);
});
test('the first draft\'s data is upgraded without free XP', async () => {
  const { store } = await open(JSON.stringify({ habits: [{ id: 'h', name: 'Read', days: ALL, done: ['2026-12-29'] }], expenses: [{ id: 'e', amount: 500, category: 'Food', note: '', day: '2026-12-29' }], budget: 9000, currency: '$' }));
  assert.equal(store.state.version, 3); assert.equal(store.state.settings.currency, 'USD'); assert.equal(store.state.quests[0].schedule[0].from, '2026-12-29'); assert.equal(store.state.expenses.length, 1);
});
test('unreadable data stays where it is until the user chooses, and newer data is never overwritten', async () => {
  const broken = await open('{oops');
  assert.equal(broken.problem.reason, 'unreadable'); await broken.store.update((s) => ({ ...s, demo: true })); assert.equal(broken.disk.m.get('kept'), '{oops');
  const newer = await open('{"version":99}');
  await newer.store.update((s) => ({ ...s, demo: true })); assert.equal(newer.disk.m.get('kept'), '{"version":99}');
});
test('B6: version 2 demo data is taken out and real entries made in it are kept', async () => {
  const { bills, budgetChecked, ...old } = demoState(TODAY, 'INR'), plain = (e) => { const { billId, ...rest } = e; return { ...rest, recurring: !!billId }; };
  const mixed = { ...old, version: 2, expenses: [...old.expenses.map(plain), plain(expense('real', TODAY, 4200, { note: 'Mine' }))], quests: [...old.quests, quest('mine', { schedule: [{ from: TODAY, days: ALL }] })], completions: { ...old.completions, mine: done(TODAY) } };
  const { store } = await open(JSON.stringify(mixed)), s = store.state;
  assert.equal(s.demo, false); assert.deepEqual(s.expenses.map((e) => e.id), ['real']); assert.deepEqual(s.quests.map((q) => q.id), ['mine']); assert.equal(s.profile, null); assert.equal(s.settings.budget, 0); assert.equal(s.bills.length, 0);
  assert.equal(s.ledger.reduce((t, e) => t + e.xp, 0), 10); assert.equal(JSON.parse(store.copyText(store.copies()[0].id)).expenses.length, mixed.expenses.length);
  assert.throws(() => store.parseBackup(JSON.stringify(demoState(TODAY, 'INR'))), /demo data/);
});
test('backups round-trip; bad files are refused and bad records dropped', async () => {
  const { store } = await open();
  await store.replace({ ...demoState(TODAY, 'INR'), demo: false });
  assert.deepEqual(store.parseBackup(store.exportJson()), { ...store.state, backup: { last: TODAY, snoozed: null } });
  for (const bad of ['nope', '[]', '{"a":1}', 'null', '{"version":99}']) assert.throws(() => store.parseBackup(bad), DataError, bad);
  assert.equal(sanitize({ version: 3, quests: [null, { id: '__proto__', name: 'x', type: 'habit' }], expenses: [{ id: 'a', amount: -1, day: TODAY }] }, TODAY).expenses.length, 0);
  assert.throws(() => migrate({ version: 1, habits: 'x' }, TODAY), DataError);
});
test('the cloud adapter is an honest stub', async () => { await assert.rejects(new FirestoreAdapter().load(), /not set up/); });
