import { isBillPayment } from '../domain/bills.js';
import { addDays, addMonths, monthEnd, monthOf, weekday } from '../domain/dates.js';
import { trainLinear, valueOf } from './linear.js';
import { mae, rmse } from './metrics.js';
import { fitScaler, mean, median, scale, usable } from './preprocess.js';

/**
 * Model 2: how much everyday money will still be spent this month?
 *
 * Bills are known amounts, so they are left out here and added back exactly by the caller.
 * Each finished month is replayed day by day: what was known on the 10th, and what was really spent after it.
 */
export const BUDGET_FEATURES = ['Spent so far', 'Days left', 'Weekend days left', 'Average day so far × days left', 'Last 7 days average × days left', 'Usually spent after this day'];
export const BUDGET_NEEDS = { months: 5, spendDays: 5 };
const MONTHS = 24, FIRST = 3;

/** One entry per finished month with enough records: spending for each day, as recorded and with one-off peaks cut. */
export function finishedMonths(expenses, today) {
  const daily = expenses.filter((e) => !isBillPayment(e) && e.day <= today);
  if (!daily.length) return [];
  const byMonth = new Map();
  let first = daily[0].day;
  for (const e of daily) { if (e.day < first) first = e.day; const m = monthOf(e.day); if (!byMonth.has(m)) byMonth.set(m, []); byMonth.get(m).push(e); }
  const months = [], now = monthOf(today);
  // A month that was joined halfway isn't a full month.
  for (let m = Number(first.slice(8)) <= FIRST ? monthOf(first) : addMonths(monthOf(first), 1); m < now; m = addMonths(m, 1)) {
    const items = byMonth.get(m) ?? [];
    // Nearly nothing recorded means the month was not tracked, not that nothing was spent.
    if (new Set(items.map((e) => e.day)).size >= BUDGET_NEEDS.spendDays) months.push(monthOfDays(m, items));
  }
  return months.slice(-MONTHS);
}
function monthOfDays(month, items) {
  const length = Number(monthEnd(month).slice(8)), days = Array.from({ length }, () => []);
  for (const e of items) days[Number(e.day.slice(8)) - 1].push(e.amount);
  return { month, length, days };
}
/** Above this, an expense counts as a one-off, such as a new phone. It is cut to this size when learning patterns. */
export function oneOffLimit(months) {
  const amounts = months.flatMap((m) => m.days.flat());
  if (!amounts.length) return Infinity;
  const usual = median(amounts), spread = median(amounts.map((a) => Math.abs(a - usual)));
  return usual + 10 * Math.max(spread, usual * 0.2);
}
const sum = (days, limit = Infinity) => days.reduce((t, day) => t + day.reduce((s, a) => s + Math.min(a, limit), 0), 0);
export const simpleRest = (days, elapsed, length) => (sum(days.slice(0, elapsed)) / elapsed) * (length - elapsed);

/** What was known at the end of day `elapsed`. `earlier` holds only months before this one. */
function features(current, elapsed, earlier, limit) {
  const { month, length, days } = current, left = length - elapsed, past = days.slice(0, elapsed), soFar = sum(past, limit), week = past.slice(-7);
  let weekends = 0;
  for (let d = elapsed + 1; d <= length; d++) if (weekday(`${month}-${String(d).padStart(2, '0')}`) >= 6) weekends++;
  const usually = mean(earlier.map((m) => sum(m.days.slice(Math.round((elapsed / length) * m.length)), limit)));
  return [soFar, left, weekends, (soFar / elapsed) * left, (sum(week, limit) / week.length) * left, usually];
}
function rowsOf(months, index, limit) {
  const m = months[index], rows = [];
  for (let d = FIRST; d < m.length; d++) rows.push({ elapsed: d, length: m.length, x: features(m, d, months.slice(0, index), limit), learn: sum(m.days.slice(d), limit), truth: sum(m.days.slice(d)), simple: simpleRest(m.days, d, m.length) });
  return rows;
}
function fit(rows) {
  const X = rows.map((r) => r.x), scaler = fitScaler(X);
  return { ...trainLinear(X.map((x) => scale(x, scaler)), rows.map((r) => r.learn), { l2: 0.05 }), scaler };
}
const raw = (fitted, x) => valueOf(fitted, scale(x, fitted.scaler)), predict = (fitted, x) => Math.max(0, raw(fitted, x));
const third = (elapsed, length) => Math.min(2, Math.floor((elapsed / length) * 3));
/** The typical miss in the first, middle and last third of a month, used to show how sure a forecast is. */
const typicalErrors = (checked, key) => [0, 1, 2].map((t) => { const misses = checked.filter((r) => third(r.elapsed, r.length) === t).map((r) => Math.abs(r[key] - r.truth)); return Math.round(mean(misses)); });

/**
 * Walk-forward check: every month from the third usable one on is predicted by a model that saw only the months before it,
 * then compared with what was really spent, one-offs included. The rival is "average day so far × days left".
 */
export function trainBudgetModel(expenses, today) {
  const months = finishedMonths(expenses, today), base = { features: BUDGET_FEATURES, months: months.length, need: BUDGET_NEEDS.months };
  if (months.length < BUDGET_NEEDS.months) return { ...base, status: 'fallback', reason: 'few', observations: { train: 0, validation: 0 } };
  const checked = [], perMonth = [];
  let trained = 0;
  for (let i = 3; i < months.length; i++) {
    const limit = oneOffLimit(months.slice(0, i)), train = [];
    for (let k = 1; k < i; k++) train.push(...rowsOf(months, k, limit));
    const fitted = fit(train), rows = rowsOf(months, i, limit).map((r) => ({ ...r, guess: predict(fitted, r.x) }));
    checked.push(...rows); trained = train.length;
    const truth = rows.map((r) => r.truth);
    perMonth.push({ month: months[i].month, model: mae(rows.map((r) => r.guess), truth), baseline: mae(rows.map((r) => r.simple), truth) });
  }
  const truth = checked.map((r) => r.truth), score = (key) => ({ mae: mae(checked.map((r) => r[key]), truth), rmse: rmse(checked.map((r) => r[key]), truth) });
  const metrics = { model: score('guess'), baseline: score('simple') }, result = { observations: { train: trained, validation: checked.length }, metrics, perMonth };
  if (!(metrics.model.mae < metrics.baseline.mae * 0.97 && metrics.model.rmse < metrics.baseline.rmse)) return { ...base, status: 'fallback', reason: 'lost', ...result, error: typicalErrors(checked, 'simple') };
  const limit = oneOffLimit(months), all = months.flatMap((_, k) => (k ? rowsOf(months, k, limit) : []));
  return { ...base, status: 'active', reason: 'won', ...result, ...fit(all), limit, error: typicalErrors(checked, 'guess') };
}

/** Everyday spending still to come after today: { status, rest, error, reason, have, need }. */
export function restOfMonth(model, expenses, today) {
  const elapsed = Number(today.slice(8)), month = monthOf(today), daily = expenses.filter((e) => !isBillPayment(e) && e.day <= today);
  const first = daily.reduce((d, e) => (e.day < d ? e.day : d), today), tracked = daily.length ? Math.round((new Date(today) - new Date(first)) / 86_400_000) + 1 : 0;
  if (tracked < 7) return { status: 'insufficient', have: tracked, need: 7 };
  const current = monthOfDays(month, daily.filter((e) => monthOf(e.day) === month)), left = current.length - elapsed;
  // Early in a month this month's average means little, so the last 30 days are used until day 7.
  const from = addDays(today, -29) > first ? addDays(today, -29) : first, span = Math.min(30, tracked);
  const recent = (daily.filter((e) => e.day >= from).reduce((t, e) => t + e.amount, 0) / span) * left;
  const error = model?.error?.[third(elapsed, current.length)] || null;
  const simple = { status: 'average', rest: elapsed < 7 ? recent : simpleRest(current.days, elapsed, current.length), error, reason: model?.reason ?? 'few', have: model?.months ?? 0, need: BUDGET_NEEDS.months };
  if (model?.status !== 'active' || elapsed < FIRST) return simple;
  const earlier = finishedMonths(expenses, today), value = raw(model, features(current, elapsed, earlier, model.limit ?? Infinity)), rest = Math.max(0, value);
  // Checked before it is shown: a real number, not far below zero, and not wildly beyond anything ever spent.
  const most = Math.max(0, ...earlier.map((m) => sum(m.days)));
  return usable(value) && earlier.length && value >= -0.1 * most && value <= most * 1.5 ? { ...simple, status: 'model', rest } : simple;
}
