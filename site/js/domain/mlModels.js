/**
 * Two small helpers for logging expenses. The habit and budget models live in js/ml/.
 *
 * Every prediction carries a status the screen must show:
 *   'model'        trained, and beat the simple average on this user's own past data
 *   'average'      a plain average, because the model is not ready or did not beat it
 *   'insufficient' not enough data, so there is no prediction
 * Backtests always train on earlier data and score on later data.
 */
import { roughly, total } from './budgetEngine.js';
import { isBillPayment } from './bills.js';

export const MIN = { expenses: 30, categoryExpenses: 8 };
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
