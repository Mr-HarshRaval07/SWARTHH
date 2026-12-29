/**
 * Small models that train in the browser on the user's own data.
 *
 * Every prediction carries a status the screen must show:
 *   'model'        trained, and beat the simple average on this user's own past data
 *   'average'      a plain average, because the model is not ready or did not beat it
 *   'insufficient' not enough data, so there is no prediction
 * Backtests always train on earlier data and score on later data.
 */
import { addDays, daysBetween, monthEnd, monthOf, weekday } from './dates.js';
import { createdDay, isDone, isDue } from './quests.js';
import { monthPlan, roughly, total } from './budgetEngine.js';
import { isBillPayment } from './bills.js';

export const MIN = { expenses: 30, categoryExpenses: 8, spendDays: 21, averageDays: 7, habitDays: 21, habitSamples: 30 };
/** Recent behaviour predicts better than old behaviour, and training time stays the same however long the history is. */
export const WINDOW = 120;
export const CONFIDENCE = 0.6;
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const byDay = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);

// ---- Expense category: Naive Bayes ----

export const tokens = (note) => note.normalize('NFKC').toLowerCase().match(/\p{L}[\p{L}\p{M}]+/gu) ?? [];

export function trainBayes(expenses) {
  const classes = new Map(), vocabulary = new Set();
  let all = 0;
  for (const e of expenses) {
    const words = tokens(e.note);
    if (!words.length) continue;
    // A correction is the user telling us directly, so it counts double.
    const weight = e.corrected ? 2 : 1;
    const c = classes.get(e.category) ?? { n: 0, words: new Map(), total: 0 };
    c.n += weight; all += weight;
    for (const w of words) { c.words.set(w, (c.words.get(w) ?? 0) + weight); c.total += weight; vocabulary.add(w); }
    classes.set(e.category, c);
  }
  return { classes, vocabulary, all };
}
export function classify(model, note) {
  const words = tokens(note).filter((w) => model.vocabulary.has(w));
  if (!words.length) return null;
  const scores = [...model.classes].map(([category, c]) => [category, Math.log(c.n / model.all)
    + words.reduce((t, w) => t + Math.log(((c.words.get(w) ?? 0) + 1) / (c.total + model.vocabulary.size)), 0)]);
  const top = Math.max(...scores.map((s) => s[1]));
  const sum = scores.reduce((t, s) => t + Math.exp(s[1] - top), 0);
  return { category: scores.find((s) => s[1] === top)[0], probability: 1 / sum };
}
const commonest = (expenses) => {
  const n = {};
  for (const e of expenses) n[e.category] = (n[e.category] ?? 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
};
export function categoryModel(expenses) {
  const data = expenses.filter((e) => tokens(e.note).length).sort(byDay);
  if (data.length < MIN.expenses) return { status: 'insufficient', have: data.length, need: MIN.expenses };
  const cut = Math.floor(data.length * 0.7), past = data.slice(0, cut), later = data.slice(cut);
  const trial = trainBayes(past), usual = commonest(past);
  const pick = (note) => { const r = classify(trial, note); return r && r.probability >= CONFIDENCE ? r.category : 'Other'; };
  const score = later.filter((e) => pick(e.note) === e.category).length / later.length;
  const baseline = later.filter((e) => e.category === usual).length / later.length;
  if (score <= baseline) return { status: 'average', usual: commonest(data), score, baseline };
  return { status: 'model', model: trainBayes(data), score, baseline, samples: data.length };
}
export function suggestCategory(trained, note) {
  if (trained.status === 'insufficient' || !tokens(note).length) return null;
  if (trained.status === 'average') return { status: 'average', category: trained.usual, sure: false };
  const r = classify(trained.model, note);
  const sure = r !== null && r.probability >= CONFIDENCE;
  return { status: 'model', category: sure ? r.category : 'Other', sure };
}

// ---- Month-end spending: ridge regression on daily totals ----

const spendFeatures = (day) => { const d = Number(day.slice(8)); return [1, d / 31, d <= 5 ? 1 : 0, weekday(day) >= 6 ? 1 : 0]; };
/** Solves (X'X + kI) w = X'y. The intercept is not shrunk. */
export function ridge(X, y, k = 1) {
  const n = X[0].length;
  const A = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) =>
    X.reduce((t, r) => t + r[i] * r[j], 0) + (i === j ? (i ? k : 1e-9) : 0)), X.reduce((t, r, m) => t + r[i] * y[m], 0)]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; }
  }
  return A.map((r, i) => r[n] / r[i]);
}
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const fitSpend = (days) => ridge(days.map((d) => spendFeatures(d.day)), days.map((d) => d.spent));
const sumDays = (w, days) => days.reduce((t, day) => t + Math.max(0, dot(w, spendFeatures(day))), 0);

export function forecastMonth(state, today) {
  // Bills are known amounts, so only day-to-day spending is predicted.
  const plan = monthPlan(state, monthOf(today)), spent = plan.paid + plan.pending + total(plan.daily);
  const daily = state.expenses.filter((e) => !isBillPayment(e));
  const oldest = addDays(today, -WINDOW), earliest = daily.reduce((d, e) => (e.day < d ? e.day : d), today);
  const first = daily.length ? (earliest < oldest ? oldest : earliest) : null;
  const count = first && first < today ? daysBetween(first, today) : 0;
  if (count < MIN.averageDays) return { status: 'insufficient', have: count, need: MIN.averageDays, spent };
  const totals = new Map();
  for (const e of daily) totals.set(e.day, (totals.get(e.day) ?? 0) + e.amount);
  const history = Array.from({ length: count }, (_, i) => { const day = addDays(first, i); return { day, spent: totals.get(day) ?? 0 }; });
  const last = monthEnd(monthOf(today));
  const ahead = Array.from({ length: daysBetween(today, last) }, (_, i) => addDays(today, i + 1));
  const usual = mean(history.map((d) => d.spent));
  const average = { status: 'average', value: roughly(spent + usual * ahead.length), spent };
  if (count < MIN.spendDays) return { ...average, reason: 'learning', have: count, need: MIN.spendDays };
  // Backtest: stand at each past day, predict the following week, compare with what happened.
  let model = 0, simple = 0;
  for (let cut = 14; cut + 7 <= count; cut++) {
    const past = history.slice(0, cut), week = history.slice(cut, cut + 7), truth = week.reduce((t, d) => t + d.spent, 0);
    model += Math.abs(sumDays(fitSpend(past), week.map((d) => d.day)) - truth);
    simple += Math.abs(mean(past.map((d) => d.spent)) * 7 - truth);
  }
  const improvement = simple ? 1 - model / simple : 0;
  if (!(model < simple)) return { ...average, reason: 'lost', improvement };
  return { status: 'model', value: roughly(spent + sumDays(fitSpend(history), ahead)), spent, improvement, samples: count };
}

// ---- Unusual expenses: median and MAD per category ----

/** Where a value belongs in a sorted list. */
function place(sorted, value) { let low = 0, high = sorted.length; while (low < high) { const m = (low + high) >> 1; if (sorted[m] < value) low = m + 1; else high = m; } return low; }
/** Median of a sorted list, optionally as if one position were missing. */
function middle(sorted, without = Infinity) {
  const n = sorted.length - (without === Infinity ? 0 : 1), at = (i) => sorted[i >= without ? i + 1 : i], m = n >> 1;
  return n % 2 ? at(m) : (at(m - 1) + at(m)) / 2;
}
/**
 * There are no "this was unusual" labels to score against, so the gate tests what the rule rests on:
 * does the median describe the next amount better than the mean? If not, a labelled rule of 3x the average is used.
 */
export function unusualExpenses(allExpenses) {
  const expenses = allExpenses.filter((e) => !isBillPayment(e));
  if (expenses.length < MIN.expenses) return { status: 'insufficient', have: expenses.length, need: MIN.expenses, flags: new Map() };
  const groups = new Map();
  for (const e of [...expenses].sort(byDay)) groups.set(e.category, [...(groups.get(e.category) ?? []), e]);
  const usable = [...groups.values()].filter((g) => g.length >= MIN.categoryExpenses);
  let med = 0, avg = 0;
  for (const g of usable) {
    const amounts = g.map((e) => e.amount), scale = median(amounts);
    const sorted = [];
    let sum = 0;
    amounts.forEach((amount, i) => {
      if (i >= 5) { med += Math.abs(middle(sorted) - amount) / scale; avg += Math.abs(sum / i - amount) / scale; }
      sorted.splice(place(sorted, amount), 0, amount); sum += amount;
    });
  }
  const status = usable.length && med < avg ? 'model' : 'average';
  const flags = new Map();
  for (const g of usable) {
    const sorted = g.map((x) => x.amount).sort((a, b) => a - b), sum = total(g), distances = new Map();
    for (const e of g) {
      // Everything is compared with the other expenses, so one large amount can't hide itself.
      const usual = status === 'model' ? middle(sorted, place(sorted, e.amount)) : (sum - e.amount) / (g.length - 1);
      let odd = e.amount > usual * 3;
      if (status === 'model') {
        // Leaving one out only gives a few different medians, so each list of distances is sorted once.
        if (!distances.has(usual)) distances.set(usual, sorted.map((a) => Math.abs(a - usual)).sort((a, b) => a - b));
        const far = distances.get(usual);
        // The floor stops identical amounts, such as a fixed bus fare, from flagging tiny changes.
        const spread = Math.max(middle(far, place(far, Math.abs(e.amount - usual))), usual * 0.1);
        odd = (0.6745 * (e.amount - usual)) / spread > 3.5 && e.amount > usual * 1.5;
      }
      if (odd) flags.set(e.id, { usual: roughly(usual) });
    }
  }
  return { status, flags };
}

// ---- Habits at risk: logistic regression ----

/** One row per scheduled day from 'start', described only by what was known before that day. */
function habitRows(quest, state, start, end) {
  const rows = [], recent = [], seen = Array(8).fill(0), kept = Array(8).fill(0);
  const rate = (done, all) => (done + 1) / (all + 2);
  let run = 0, all = 0, good = 0;
  for (let day = createdDay(quest) > start ? createdDay(quest) : start; day <= end; day = addDays(day, 1)) {
    if (!isDue(quest, day)) continue;
    const done = isDone(state, quest.id, day), w = weekday(day);
    if (all >= 3) rows.push({ day, missed: done ? 0 : 1, usual: 1 - rate(good, all), x: [1, rate(recent.filter(Boolean).length, recent.length), rate(kept[w], seen[w]), Math.min(run, 14) / 14, w >= 6 ? 1 : 0] });
    all++; seen[w]++; if (done) { good++; kept[w]++; }
    recent.push(done); if (recent.length > 7) recent.shift();
    run = done ? run + 1 : 0;
  }
  return rows;
}
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
export function trainLogistic(rows, steps = 400, rate = 0.8, decay = 0.002) {
  const w = rows[0].x.map(() => 0);
  for (let s = 0; s < steps; s++) {
    const g = w.map(() => 0);
    for (const r of rows) { const err = sigmoid(dot(w, r.x)) - r.missed; r.x.forEach((x, i) => { g[i] += err * x; }); }
    w.forEach((_, i) => { w[i] -= rate * (g[i] / rows.length + (i ? decay * w[i] : 0)); });
  }
  return w;
}
const brier = (rows, guess) => mean(rows.map((r) => (guess(r) - r.missed) ** 2));
/**
 * The slow part: learns from the last 120 days up to yesterday. What happens today can't change it,
 * so once a day is enough. The result is plain JSON and can be stored.
 */
export function trainHabits(state, today) {
  const yesterday = addDays(today, -1), start = addDays(today, -WINDOW);
  const rows = state.quests.filter((q) => !q.archived).flatMap((q) => habitRows(q, state, start, yesterday)).sort(byDay);
  const span = rows.length ? daysBetween(rows[0].day, today) : 0, misses = rows.filter((r) => r.missed).length;
  if (span < MIN.habitDays || rows.length < MIN.habitSamples) return { day: today, status: 'insufficient', have: span, need: MIN.habitDays };
  const cutDay = rows[Math.floor(rows.length * 0.7)].day, past = rows.filter((r) => r.day < cutDay), later = rows.filter((r) => r.day >= cutDay);
  const varied = (rs) => rs.filter((r) => r.missed).length >= 3 && rs.filter((r) => !r.missed).length >= 3;
  let status = 'average', improvement = 0;
  if (misses >= 5 && varied(past)) {
    const trial = trainLogistic(past), simple = brier(later, (r) => r.usual), model = brier(later, (r) => sigmoid(dot(trial, r.x)));
    improvement = simple ? 1 - model / simple : 0;
    if (model < simple) status = 'model';
  }
  return { day: today, status, improvement, samples: rows.length, weights: status === 'model' ? trainLogistic(rows) : null };
}
/** The quick part: applies what was learned to the quests still open today. */
export function risksToday(trained, state, today) {
  if (trained.status === 'insufficient') return [];
  return state.quests.filter((q) => !q.archived && isDue(q, today) && !isDone(state, q.id, today)).flatMap((q) => {
    const row = habitRows(q, state, addDays(today, -WINDOW), today).at(-1);
    if (row?.day !== today) return [];
    const chance = trained.weights ? sigmoid(dot(trained.weights, row.x)) : row.usual;
    return chance >= 0.5 ? [{ questId: q.id, chance }] : [];
  });
}
export function habitsAtRisk(state, today) { const trained = trainHabits(state, today); return { ...trained, risks: risksToday(trained, state, today) }; }
