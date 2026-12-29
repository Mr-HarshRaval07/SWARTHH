import { mean } from './preprocess.js';

/** Average surprise at the true answers. Confident mistakes cost the most, and 0.693 is a coin flip. */
export function logLoss(chances, labels) {
  return mean(chances.map((p, i) => { const safe = Math.min(1 - 1e-12, Math.max(1e-12, p)); return -(labels[i] ? Math.log(safe) : Math.log(1 - safe)); }));
}
/** Scores yes/no guesses at 50%. Precision and recall are null when nothing makes them meaningful. */
export function classification(chances, labels) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  chances.forEach((p, i) => { if (p >= 0.5) { if (labels[i]) tp++; else fp++; } else if (labels[i]) fn++; else tn++; });
  return { logLoss: logLoss(chances, labels), accuracy: (tp + tn) / Math.max(1, labels.length), precision: tp + fp ? tp / (tp + fp) : null, recall: tp + fn ? tp / (tp + fn) : null };
}
export const mae = (guesses, truth) => mean(guesses.map((g, i) => Math.abs(g - truth[i])));
export const rmse = (guesses, truth) => Math.sqrt(mean(guesses.map((g, i) => (g - truth[i]) ** 2)));
