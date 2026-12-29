import { HABIT_NEEDS } from '../ml/habitModel.js';
import { MODEL_VERSION } from '../ml/trainer.js';
import { button, esc } from './common.js';

const WHY = {
  habit: { few: (m) => `Too few observations. It needs ${HABIT_NEEDS.days} days with recorded times and ${HABIT_NEEDS.rows} rows. There are ${m.days} days.`, same: () => 'Too little variety: habits were almost always, or almost never, done.', lost: () => 'It did not beat the baseline on the validation days, so the baseline is used.', won: () => 'It beat the baseline on days it had never seen.' },
  budget: { few: (m) => `It needs ${m.need} finished months of expenses. There are ${m.months}.`, lost: () => 'It did not beat the baseline on past months, so the baseline is used.', won: () => 'It beat the baseline on months it had never seen.' },
};
const fixed = (n, d = 3) => (n === null || n === undefined ? 'n/a' : n.toFixed(d)), pct = (n) => (n === null || n === undefined ? 'n/a' : `${(n * 100).toFixed(1)}%`);
const status = (m) => `<p><span class="badge ${m.status === 'active' ? 'model' : 'average'}">${m.status === 'active' ? 'Model active' : 'Fallback in use'}</span></p>`;
const table = (rows) => `<div class="scroll"><table><thead><tr><th scope="col">On validation data</th><th scope="col">Model</th><th scope="col">Baseline</th></tr></thead><tbody>${rows.map(([n, a, b]) => `<tr><th scope="row">${n}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`).join('')}</tbody></table></div>`;
/** Weights belong to scaled features, so their sizes can be compared directly. */
const weights = (m) => (m.weights ? `<details id="w-${m.features.length}"><summary>Learned parameters</summary><ul class="plain weights">${m.weights.map((w, i) => { const most = Math.max(...m.weights.map(Math.abs)) || 1; return `<li><span class="small">${m.features[i]}</span><span class="wbar"><i class="${w < 0 ? 'neg' : ''}" style="width:${(Math.abs(w) / most) * 50}%"></i></span><span class="num small">${Math.abs(w) >= 100 ? Math.round(w).toLocaleString() : w.toFixed(3)}</span></li>`; }).join('')}<li class="small">Bias <span class="num">${Math.abs(m.bias) >= 100 ? Math.round(m.bias).toLocaleString() : m.bias.toFixed(3)}</span></li></ul></details>` : '');
/** Model error against baseline error for each checked month. Shares only, so no amounts are shown. */
function chart(months) {
  const w = 320, h = 120, most = Math.max(...months.flatMap((m) => [m.model, m.baseline])) || 1, x = (i) => 10 + (i * (w - 20)) / Math.max(1, months.length - 1), y = (v) => h - 8 - (v / most) * (h - 20), line = (k) => months.map((m, i) => `${x(i)},${y(m[k])}`).join(' ');
  return `<figure><svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Error in each checked month for the model and the baseline. Lower is better."><polyline points="${line('baseline')}" class="base"/><polyline points="${line('model')}" class="ours"/>${months.map((m, i) => `<circle cx="${x(i)}" cy="${y(m.model)}" r="3.5"/>`).join('')}</svg><figcaption class="small muted">Error in each checked month, ${months[0].month} to ${months.at(-1).month}. Lower is better. Solid: model. Dashed: baseline.</figcaption></figure>`;
}
export function modelsScreen({ state, models }) {
  const m = models.current, top = `<header class="full row wrap"><h1>Model evaluation</h1><span class="badge model">Developer mode</span></header>`;
  const tool = `<div class="row wrap start">${button(models.busy ? 'Training…' : 'Train again now', 'retrain', { cls: 'accent', attrs: models.busy ? 'disabled' : '' })}</div>`;
  if (!m) return `${top}<section class="card stack full"><p>${models.error ? `Training failed: ${esc(models.error)}` : 'No model has been trained yet.'}</p>${tool}</section>`;
  const { habit: h, budget: b } = m, hm = h.metrics, bm = b.metrics;
  return `${top}${state.demo ? '<p class="card alert full"><strong>These scores come from invented demo data.</strong> They show that the code works, and say nothing about real people.</p>' : ''}
  <section class="card dark stack" id="habit-model"><h2>Habit model: logistic regression</h2>${status(h)}<p class="small">${WHY.habit[h.reason](h)}</p>
    <dl><dt>Training observations</dt><dd class="num">${h.observations.train}</dd><dt>Validation observations</dt><dd class="num">${h.observations.validation}</dd>${h.cut ? `<dt>Validation starts</dt><dd class="num">${h.cut}</dd>` : ''}</dl>
    ${hm ? table([['Log loss (lower is better)', fixed(hm.model.logLoss), fixed(hm.baseline.logLoss)], ['Accuracy', pct(hm.model.accuracy), pct(hm.baseline.accuracy)], ['Precision', pct(hm.model.precision), pct(hm.baseline.precision)], ['Recall', pct(hm.model.recall), pct(hm.baseline.recall)]]) : ''}${weights(h)}<p class="small">Baseline: how often that habit was done in that part of the day before.</p></section>
  <section class="card dark stack" id="budget-model"><h2>Budget model: linear regression</h2>${status(b)}<p class="small">${WHY.budget[b.reason](b)}</p>
    <dl><dt>Finished months</dt><dd class="num">${b.months}</dd><dt>Training observations</dt><dd class="num">${b.observations.train}</dd><dt>Validation observations</dt><dd class="num">${b.observations.validation}</dd></dl>
    ${bm ? table([['MAE (lower is better)', (bm.model.mae / 100).toFixed(0), (bm.baseline.mae / 100).toFixed(0)], ['RMSE (lower is better)', (bm.model.rmse / 100).toFixed(0), (bm.baseline.rmse / 100).toFixed(0)]]) + `<p class="small">In ${state.settings.currency}, averaged over every checked day.</p>` : ''}${b.perMonth ? chart(b.perMonth) : ''}${weights(b)}<p class="small">Baseline: average day so far × days left.</p></section>
  <section class="card stack full"><h2>System</h2><dl><dt>Model version</dt><dd>${MODEL_VERSION}</dd><dt>Trained</dt><dd>${new Date(m.trainedAt).toLocaleString('en-GB')}</dd><dt>Training time</dt><dd class="num">${m.took} ms, in the background</dd><dt>Records at training</dt><dd class="num">${m.records}</dd></dl>
    <p class="muted small">Trains again after a day with 15 new records, or after 7 days. A tap never starts it. Only totals and parameters appear here, never your entries.</p>${tool}</section>`;
}
