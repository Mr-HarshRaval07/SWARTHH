// Trains both models on the invented demo data and prints their scores: npm run evaluate [YYYY-MM-DD]
// The demo is seeded, so the same day always gives the same numbers. They say nothing about real people.
import { demoState } from '../site/js/data/demo.js';
import { trainAll, trainingData } from '../site/js/ml/trainer.js';

const day = process.argv[2] ?? '2026-12-30';
if (!/^\d{4}-\d\d-\d\d$/.test(day)) { console.error('Give the day as YYYY-MM-DD.'); process.exit(1); }
const { habit, budget } = trainAll(trainingData(demoState(day, 'INR')), day);
const pct = (x) => `${(x * 100).toFixed(1)}%`, rupees = (x) => `₹${Math.round(x / 100).toLocaleString('en-IN')}`;
const table = (model, rows) => {
  const { model: ours, baseline } = model.metrics ?? {};
  return ours ? console.table(Object.fromEntries(rows.map(([name, key, show]) => [name, { model: show(ours[key]), baseline: show(baseline[key]) }]))) : console.log('Not enough data for this day.');
};
console.log(`Invented demo data on ${day}. These scores say nothing about real people.\n\nHabit model`);
table(habit, [['Log loss', 'logLoss', (x) => x.toFixed(3)], ['Accuracy', 'accuracy', pct], ['Precision', 'precision', pct], ['Recall', 'recall', pct]]);
console.log('Spending model');
table(budget, [['Average error', 'mae', rupees], ['RMSE', 'rmse', rupees]]);
