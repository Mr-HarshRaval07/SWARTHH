import { dot, mean } from './preprocess.js';

export const valueOf = ({ weights, bias }, x) => bias + dot(weights, x);

/** Solves A·w = b by Gaussian elimination, always dividing by the largest number available to stay accurate. */
export function solve(A, b) {
  const n = b.length, m = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[best][i])) best = r;
    [m[i], m[best]] = [m[best], m[i]];
    if (Math.abs(m[i][i]) < 1e-12) throw new Error('No single solution');
    for (let r = 0; r < n; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c]; }
  }
  return m.map((row, i) => row[n] / row[i]);
}
/**
 * Linear regression by least squares, solved exactly with the normal equations: (X'X + l2·n·I) w = X'y.
 * Rows must be scaled, so each feature averages 0 and the bias is just the average answer.
 * The l2 part keeps weights small and also makes the equations solvable when two features say the same thing.
 */
export function trainLinear(X, y, { l2 = 0.01 } = {}) {
  const n = X.length, width = X[0].length, bias = mean(y);
  const A = Array.from({ length: width }, (_, i) => Array.from({ length: width }, (_, j) => X.reduce((t, r) => t + r[i] * r[j], 0) + (i === j ? l2 * n : 0)));
  const b = Array.from({ length: width }, (_, i) => X.reduce((t, r, k) => t + r[i] * (y[k] - bias), 0));
  return { weights: solve(A, b), bias };
}
