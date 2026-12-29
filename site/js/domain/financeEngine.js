import { restOfMonth } from '../ml/budgetModel.js';
import { monthPlan, roughly, total } from './budgetEngine.js';
import { monthOf } from './dates.js';

/** Spending here is never a target for cutting. Only the rest may be mentioned as something to look at. */
export const FLEXIBLE = ['Shopping', 'Fun', 'Other'];

/**
 * The month-end forecast: money already spent and bills still due are exact, and only everyday spending ahead is estimated.
 * The budget rules stay in charge. This never changes any record.
 */
export function forecastMonth(state, today, model = null) {
  const plan = monthPlan(state, monthOf(today)), everyday = total(plan.daily), fixed = plan.paid + plan.pending, spent = fixed + everyday;
  const ahead = restOfMonth(model, state.expenses, today);
  if (ahead.status === 'insufficient') return { ...ahead, spent };
  const value = roughly(spent + ahead.rest), scores = model?.metrics;
  const improvement = ahead.status === 'model' && scores ? 1 - scores.model.mae / scores.baseline.mae : 0;
  return { ...ahead, value, spent, fixed, everyday, improvement, error: ahead.error ? roughly(ahead.error) : null, over: state.settings.budget ? value - state.settings.budget : null };
}
