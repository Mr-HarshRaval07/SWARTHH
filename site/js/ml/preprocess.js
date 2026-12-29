/** Shared steps between raw records and a model. Nothing here knows what the numbers mean. */
export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);

/**
 * Standardising: each feature becomes (value - mean) / spread, so gradient descent isn't pulled by the largest unit
 * and regularization treats all weights alike. Fit it on training rows only, or validation data leaks into training.
 */
export function fitScaler(X) {
  const centre = X[0].map((_, i) => mean(X.map((r) => r[i])));
  // A feature that never changes has no spread. Dividing by 1 turns it into zeros instead of NaN.
  const spread = X[0].map((_, i) => Math.sqrt(mean(X.map((r) => (r[i] - centre[i]) ** 2))) || 1);
  return { centre, spread };
}
export const scale = (x, { centre, spread }) => x.map((v, i) => (v - centre[i]) / spread[i]);

/** Splits rows that carry a `day` so that every training day is earlier than every validation day. One day is never on both sides. */
export function splitByTime(rows, share = 0.75) {
  const days = [...new Set(rows.map((r) => r.day))].sort(), cut = days[Math.floor(days.length * share)];
  return { train: rows.filter((r) => r.day < cut), validation: rows.filter((r) => r.day >= cut), cut };
}
export const usable = (n) => typeof n === 'number' && Number.isFinite(n);
