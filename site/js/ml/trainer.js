import { daysBetween } from '../domain/dates.js';
import { trainBudgetModel } from './budgetModel.js';
import { trainHabitModel } from './habitModel.js';

/** Raise this whenever features or training change, so that old parameters are never used with new code. */
export const MODEL_VERSION = 1;
const NEW_RECORDS = 15, OLDEST = 7;

/** Only what training needs. Weight, height, age, injuries, moods and notes never reach a model. */
export const trainingData = ({ quests, completions, pauses = [], seen, expenses, workoutLogs }) => ({
  quests: quests.map(({ id, archived, schedule }) => ({ id, archived, schedule })), completions, pauses: pauses.map(({ from, to }) => ({ from, to })), seen,
  expenses: expenses.map(({ amount, day, createdDay, billId }) => ({ amount, day, createdDay, billId })), workoutLogs: workoutLogs.map(({ day }) => ({ day })),
});
export const recordCount = (state) => state.expenses.length + Object.values(state.completions).reduce((t, days) => t + Object.keys(days).length, 0);

/** Ticking a habit never retrains. A new day with enough new records does, and so does a week without training. */
export function shouldTrain(saved, state, today) {
  if (!saved || saved.version !== MODEL_VERSION || !saved.day || saved.day > today) return true;
  const age = daysBetween(saved.day, today);
  return age >= OLDEST || (age >= 1 && Math.abs(recordCount(state) - saved.records) >= NEW_RECORDS);
}
/** Trains and checks both models. The result is plain JSON: parameters, scores and when it was made. */
export function trainAll(data, today, now = new Date()) {
  const started = performance.now(), records = recordCount(data);
  const habit = trainHabitModel(data, today), budget = trainBudgetModel(data.expenses, today);
  return { version: MODEL_VERSION, day: today, trainedAt: now.toISOString(), records, took: Math.round(performance.now() - started), habit, budget };
}
