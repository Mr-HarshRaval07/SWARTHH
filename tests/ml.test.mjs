// Every number here comes from invented data with a known answer. It tests the algorithms and says nothing about real users.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, TODAY, expense, quest, state } from './helpers.mjs';
import { addDays, weekday } from '../site/js/domain/dates.js';
import { fitScaler, scale, splitByTime } from '../site/js/ml/preprocess.js';
import { classification, logLoss, mae, rmse } from '../site/js/ml/metrics.js';
import { chanceOf, sigmoid, trainLogistic } from '../site/js/ml/logistic.js';
import { solve, trainLinear, valueOf } from '../site/js/ml/linear.js';
import { habitOutlook, habitRows, trainHabitModel } from '../site/js/ml/habitModel.js';
import { finishedMonths, restOfMonth, trainBudgetModel } from '../site/js/ml/budgetModel.js';
import { MODEL_VERSION, shouldTrain, trainAll, trainingData } from '../site/js/ml/trainer.js';
import { forecastMonth } from '../site/js/domain/financeEngine.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`);
export const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('metrics match answers worked out by hand', () => {
  near(logLoss([0.5, 0.5], [1, 0]), Math.log(2)); near(logLoss([0.9, 0.2], [1, 0]), -(Math.log(0.9) + Math.log(0.8)) / 2); assert.ok(Number.isFinite(logLoss([0, 1], [1, 0])));
  const c = classification([0.9, 0.8, 0.3, 0.1], [1, 0, 1, 0]); assert.equal(c.accuracy, 0.5); assert.equal(c.precision, 0.5); assert.equal(c.recall, 0.5);
  assert.equal(classification([0.1], [0]).precision, null); assert.equal(mae([1, 5], [2, 2]), 2); near(rmse([1, 5], [2, 2]), Math.sqrt(5));
});
test('scaling centres each feature and survives one that never changes', () => {
  const X = [[1, 5], [3, 5]], s = fitScaler(X); assert.deepEqual(X.map((x) => scale(x, s)), [[-1, 0], [1, 0]]);
});
test('logistic regression: the gradient is right, the loss only falls, and known weights are found again', () => {
  const r = random(5), X = Array.from({ length: 4000 }, () => [r() * 2 - 1, r() * 2 - 1]), y = X.map((x) => (r() < sigmoid(0.4 + 2 * x[0] - x[1]) ? 1 : 0));
  assert.equal(sigmoid(0), 0.5);
  // One step from zero must follow the numerical slope of the loss.
  const loss = (w, b) => logLoss(X.map((x) => sigmoid(b + w[0] * x[0] + w[1] * x[1])), y), one = trainLogistic(X, y, { rate: 1, l2: 0, steps: 1 }), h = 1e-5;
  near(-one.weights[0], (loss([h, 0], 0) - loss([-h, 0], 0)) / (2 * h), 1e-6); near(-one.bias, (loss([0, 0], h) - loss([0, 0], -h)) / (2 * h), 1e-6);
  const m = trainLogistic(X, y, { l2: 0, steps: 3000, rate: 1 }); near(m.weights[0], 2, 0.2); near(m.weights[1], -1, 0.2); near(m.bias, 0.4, 0.12);
  assert.ok(m.losses.every((l, i) => !i || l <= m.losses[i - 1] + 1e-12));
  const strong = trainLogistic(X, y, { l2: 1, steps: 3000 }); assert.ok(Math.abs(strong.weights[0]) < Math.abs(m.weights[0]) / 2, 'regularization shrinks weights');
  assert.ok(chanceOf(m, [1, -1]) > 0.9);
});
test('linear regression: solves equations and finds a known line again', () => {
  solve([[0, 2], [3, 1]], [4, 5]).forEach((v, i) => near(v, [1, 2][i], 1e-9)); assert.throws(() => solve([[1, 1], [1, 1]], [1, 2]));
  const r = random(9), raw = Array.from({ length: 200 }, () => [r() * 10, r() * 1000]), y = raw.map(([a, b]) => 7 + 3 * a - 0.02 * b), s = fitScaler(raw), m = trainLinear(raw.map((x) => scale(x, s)), y, { l2: 0 });
  near(valueOf(m, scale([4, 500], s)), 7 + 12 - 10, 1e-6);
  const twins = raw.map(([a]) => [a, a]), ts = fitScaler(twins); assert.ok(trainLinear(twins.map((x) => scale(x, ts)), y).weights.every(Number.isFinite), 'two identical features');
});
test('splitting by time never puts one day, or a later day, on the training side', () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ day: addDays('2026-01-01', i >> 1) })), { train, validation } = splitByTime(rows);
  assert.equal(train.length + validation.length, 40); assert.ok(train.at(-1).day < validation[0].day);
});

/** Mornings on weekdays, evenings on most weekends. */
function patterned(days = 90, end = TODAY, seed = 3) {
  const r = random(seed), from = addDays(end, -days), q = quest('a', { schedule: [{ from, days: ALL }] }), completions = { a: {} }, seen = {};
  for (let d = from; d < end; d = addDays(d, 1)) { seen[d] = true; const weekend = weekday(d) >= 6; if (r() < (weekend ? 0.35 : 0.92)) completions.a[d] = { done: true, at: weekend ? 1200 : 450 }; }
  return state({ quests: [q], completions, seen }, from);
}
test('habit rows: parts after the habit was done are left out, and missed days are three misses', () => {
  const days = [5, 4, 3, 2, 1].map((n) => addDays(TODAY, -n)), s = state({ quests: [quest('a', { schedule: [{ from: days[0], days: ALL }] })], seen: Object.fromEntries(days.map((d) => [d, true])),
    completions: { a: { [days[0]]: { done: true, at: 1 }, [days[1]]: { done: true, at: 1 }, [days[2]]: { done: true, at: 1 }, [days[3]]: { done: true, at: 800 } } } });
  const rows = habitRows(s, TODAY); assert.deepEqual(rows.map((r) => [r.day, r.y]), [[days[3], 0], [days[3], 1], [days[4], 0], [days[4], 0], [days[4], 0]]);
  // A day when SWARTHH was never opened says nothing.
  const { [days[4]]: _, ...seen } = s.seen; assert.equal(habitRows({ ...s, seen }, TODAY).length, 2);
  // Done, but ticked later from memory: no time, so no row. And nothing before the first recorded time.
  assert.equal(habitRows({ ...s, completions: { a: { ...s.completions.a, [days[3]]: { done: true } } } }, TODAY).filter((r) => r.day === days[3]).length, 0);
  assert.equal(habitRows({ ...s, completions: { a: { [days[0]]: { done: true } } } }, TODAY).length, 0);
});
test('no leaks: a row never changes when today or any later day changes', () => {
  const s = patterned(), cut = addDays(TODAY, -20), rows = habitRows(s, TODAY).filter((r) => r.day <= cut), changed = structuredClone(s);
  for (const d of Object.keys(changed.completions.a)) if (d > cut) delete changed.completions.a[d];
  changed.completions.a[TODAY] = { done: true, at: 5 };
  assert.deepEqual(habitRows(changed, TODAY).filter((r) => r.day <= cut), rows); assert.ok(habitRows(changed, TODAY).every((r) => r.day < TODAY));
  assert.deepEqual(trainHabitModel({ ...s, completions: { a: { ...s.completions.a, [TODAY]: { done: true, at: 5 } } } }, TODAY), trainHabitModel(s, TODAY));
});
test('habit model: learns a real pattern, beats the plain rate and predicts the right part of the day', () => {
  const s = patterned(150), m = trainHabitModel(s, TODAY); // TODAY is a Wednesday
  assert.equal(m.status, 'active'); assert.ok(m.metrics.model.logLoss < m.metrics.baseline.logLoss);
  const weekdayOutlook = habitOutlook(m, s, s.quests[0], TODAY, 300), saturday = addDays(TODAY, 3), more = patterned(153, saturday);
  assert.equal(weekdayOutlook.status, 'model'); assert.equal(weekdayOutlook.part, 'morning'); assert.ok(weekdayOutlook.chance > 0.7);
  const w = habitOutlook(m, more, more.quests[0], saturday, 300); assert.ok(w.chance < weekdayOutlook.chance - 0.2);
  assert.deepEqual(habitOutlook(JSON.parse(JSON.stringify(m)), s, s.quests[0], TODAY, 300), weekdayOutlook, 'saved and loaded parameters predict the same');
  assert.equal(habitOutlook({ ...m, weights: m.weights.map(() => NaN) }, s, s.quests[0], TODAY).status, 'average', 'a broken model is never shown');
});
test('habit model: says so when there is too little, too little variety, or nothing to win', () => {
  assert.equal(trainHabitModel(patterned(10), TODAY).reason, 'few'); assert.equal(trainHabitModel(state(), TODAY).reason, 'few');
  const always = patterned(90); for (const d of Object.keys(always.seen)) always.completions.a[d] = { done: true, at: 450 };
  assert.equal(trainHabitModel(always, TODAY).reason, 'same'); assert.equal(habitOutlook(trainHabitModel(always, TODAY), always, always.quests[0], TODAY).status, 'average');
  assert.equal(habitOutlook(null, state({ quests: [quest('a', { schedule: [{ from: TODAY, days: ALL }] })] }), quest('a', { schedule: [{ from: TODAY, days: ALL }] }), TODAY).status, 'insufficient');
});

/** Money goes fast in the first ten days of a month and slowly after. */
function months(n, { heavy = 6, seed = 4 } = {}) {
  const r = random(seed), list = []; let i = 0;
  for (let d = `${addDays(`${TODAY.slice(0, 7)}-01`, -n * 30).slice(0, 7)}-01`; d <= TODAY; d = addDays(d, 1)) list.push(expense(`e${i++}`, d, Math.round((Number(d.slice(8)) <= 10 ? heavy : 1) * (8000 + r() * 4000))));
  return list;
}
test('budget model: beats the plain average on uneven months and keeps honest scores', () => {
  const list = months(8), at = '2026-12-10', known = list.filter((e) => e.day <= at), m = trainBudgetModel(known, at);
  assert.equal(m.status, 'active'); assert.ok(m.metrics.model.mae < m.metrics.baseline.mae / 2); assert.ok(m.perMonth.length >= 4);
  const truth = list.filter((e) => e.day > at && e.day <= '2026-12-30').reduce((t, e) => t + e.amount, 0) * (21 / 20), rest = restOfMonth(m, known, at);
  assert.equal(rest.status, 'model'); assert.ok(Math.abs(rest.rest - truth) / truth < 0.25, `${rest.rest} against ${truth}`);
  assert.deepEqual(restOfMonth(JSON.parse(JSON.stringify(m)), known, at), rest);
});
test('budget model: steady spending gives it nothing to win, and little history is not trained on', () => {
  const flat = months(8).map((e) => ({ ...e, amount: 10000 })), m = trainBudgetModel(flat, TODAY); assert.equal(m.status, 'fallback'); assert.equal(m.reason, 'lost');
  const f = forecastMonth(state({ expenses: flat.filter((e) => e.day <= '2026-12-15') }), '2026-12-15', m); assert.equal(f.status, 'average'); assert.equal(f.value, 310000);
  assert.equal(trainBudgetModel(months(3), TODAY).reason, 'few'); assert.equal(restOfMonth(null, [expense('a', TODAY, 100)], TODAY).status, 'insufficient');
  assert.equal(restOfMonth({ ...trainBudgetModel(months(8), TODAY), weights: Array(6).fill(1e12) }, months(8), '2026-12-15').status, 'average', 'an absurd forecast is never shown');
});
test('budget data: months joined halfway, untracked months, bills and future days are left out', () => {
  const list = [expense('a', '2026-08-20', 100), ...Array.from({ length: 30 }, (_, i) => expense(`s${i}`, addDays('2026-09-01', i), 100)), expense('o', '2026-10-04', 100), ...Array.from({ length: 30 }, (_, i) => expense(`n${i}`, addDays('2026-11-01', i), 100)), expense('rent', '2026-11-02', 900000, { billId: 'r' })];
  const m = finishedMonths(list, TODAY); assert.deepEqual(m.map((x) => x.month), ['2026-09', '2026-11']); assert.equal(m[1].days.flat().reduce((a, b) => a + b, 0), 3000); assert.deepEqual(m.map((x) => x.length), [30, 30]);
});
test('budget model: one phone purchase does not change what a usual month looks like', () => {
  const list = months(8), odd = [...list, expense('phone', '2026-10-15', 5_000_000)], a = restOfMonth(trainBudgetModel(list, '2026-12-10'), list, '2026-12-10'), b = restOfMonth(trainBudgetModel(odd, '2026-12-10'), odd, '2026-12-10');
  assert.ok(Math.abs(a.rest - b.rest) / a.rest < 0.25, `${a.rest} and ${b.rest}`);
});
test('bills are added exactly and never guessed', () => {
  const daily = Array.from({ length: 15 }, (_, i) => expense(`e${i}`, addDays('2026-12-01', i), 10000)), s = state({ expenses: daily, bills: [{ id: 'r', name: 'Rent', category: 'Bills', amount: 500000, day: 20, from: '2026-12', until: null, skipped: [] }], settings: { currency: 'INR', theme: 'system', budget: 700000, chime: false } });
  const f = forecastMonth(s, '2026-12-15'); assert.equal(f.value, 310000 + 500000); assert.equal(f.over, 110000);
});
test('training: runs when it is worth it, never for one tick, and never sees health or notes', () => {
  const s = { ...patterned(), expenses: months(8) }, saved = trainAll(trainingData(s), TODAY); assert.equal(saved.version, MODEL_VERSION);
  assert.equal(shouldTrain(null, s, TODAY), true); assert.equal(shouldTrain(saved, s, TODAY), false);
  const plus = (n) => ({ ...s, expenses: [...s.expenses, ...Array.from({ length: n }, (_, i) => expense(`p${i}`, TODAY, 1))] }), tomorrow = addDays(TODAY, 1);
  assert.equal(shouldTrain(saved, plus(100), TODAY), false); assert.equal(shouldTrain(saved, plus(1), tomorrow), false); assert.equal(shouldTrain(saved, plus(15), tomorrow), true); assert.equal(shouldTrain(saved, s, addDays(TODAY, 7)), true); assert.equal(shouldTrain({ ...saved, version: 0 }, s, TODAY), true);
  const text = JSON.stringify(trainingData({ ...s, profile: { weight: 68, injuries: ['knee'] }, expenses: [expense('n', TODAY, 5, { note: 'secret' })], reset: { notes: [{ text: 'sad' }] } })); assert.doesNotMatch(text, /weight|knee|secret|sad|name/);
});
