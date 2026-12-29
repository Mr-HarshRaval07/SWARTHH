import { dot } from './preprocess.js';

/** Turns any number into a chance between 0 and 1. */
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));
export const chanceOf = ({ weights, bias }, x) => sigmoid(bias + dot(weights, x));

/**
 * Logistic regression by batch gradient descent. Rows must already be scaled.
 *
 * Loss = average log loss + (l2 / 2) * sum of squared weights. Its gradient is simply (chance - label) * feature,
 * averaged over all rows, plus l2 * weight. The bias is not regularized: it only sets the overall rate.
 * Stops early once the loss hardly moves. `losses` is kept so tests can check that it really falls.
 */
export function trainLogistic(X, y, { rate = 0.5, l2 = 0.01, steps = 500, tolerance = 1e-7 } = {}) {
  const n = X.length, width = X[0].length, weights = Array(width).fill(0), losses = [];
  let bias = 0;
  for (let step = 0; step < steps; step++) {
    const slope = Array(width).fill(0);
    let biasSlope = 0, loss = 0;
    for (let r = 0; r < n; r++) {
      const x = X[r];
      let z = bias;
      for (let i = 0; i < width; i++) z += weights[i] * x[i];
      const error = sigmoid(z) - y[r];
      // log(1 + e^z) - y*z is log loss written so that large z can't overflow.
      loss += Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z))) - y[r] * z;
      biasSlope += error;
      for (let i = 0; i < width; i++) slope[i] += error * x[i];
    }
    losses.push(loss / n + (l2 / 2) * dot(weights, weights));
    if (step && Math.abs(losses[step - 1] - losses[step]) < tolerance) break;
    bias -= rate * (biasSlope / n);
    for (let i = 0; i < width; i++) weights[i] -= rate * (slope[i] / n + l2 * weights[i]);
  }
  return { weights, bias, losses };
}
