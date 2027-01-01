import { addDays, weekday } from '../domain/dates.js';
import { completion, createdDay, isDone, isOpen } from '../domain/quests.js';
import { chanceOf, trainLogistic } from './logistic.js';
import { classification } from './metrics.js';
import { fitScaler, scale, splitByTime, usable } from './preprocess.js';

/**
 * Model 1: how likely is a habit to be done in a part of the day, given that it isn't done yet?
 *
 * Every due day gives up to three rows, one per part of the day, until the habit is done:
 *   done in the evening -> morning: no, afternoon: no, evening: yes
 *   never done          -> no, no, no
 * Parts after the habit was done are not rows, because nothing could happen in them any more.
 * The chance for the whole day follows from the parts: 1 - (chance of missing every part).
 */
export const PARTS = [{ id: 'morning', from: 0 }, { id: 'afternoon', from: 720 }, { id: 'evening', from: 1020 }];
export const partOf = (minutes) => PARTS.findLastIndex((p) => minutes >= p.from);
export const HABIT_FEATURES = ['Afternoon', 'Evening', 'Weekend', 'Kept in the last 7 times', 'Usually done in this part of the day', 'Usual rate on this weekday', 'Current run (up to 14)'];
export const HABIT_NEEDS = { days: 21, rows: 60, each: 8, checked: 20, checkedEach: 4 };
const WINDOW = 180;

/** Days when SWARTHH was open or something was recorded. On any other day nobody knows what happened, so it is not a miss. */
export function observedDays(data) {
  const days = new Set(Object.keys(data.seen ?? {}));
  for (const done of Object.values(data.completions)) for (const day of Object.keys(done)) days.add(day);
  for (const e of data.expenses ?? []) days.add(e.createdDay);
  for (const w of data.workoutLogs ?? []) days.add(w.day);
  return days;
}
/** Times were not recorded in early versions. Learning starts on the first day that has one. */
function firstTimedDay(data) {
  let first = null;
  for (const done of Object.values(data.completions)) for (const [day, c] of Object.entries(done)) if (c.done && usable(c.at) && (first === null || day < first)) first = day;
  return first;
}
const rate = (good, all) => (good + 1) / (all + 2);
/** Walks one habit's days in order. `visit` sees only what was known before each day, which is what prevents leaks from the future. */
function walk(quest, data, observed, start, end, visit) {
  const recent = [], byDay = Array.from({ length: 8 }, () => [0, 0]), byPart = PARTS.map(() => [0, 0]);
  let run = 0, all = 0, good = 0, timed = 0;
  const first = createdDay(quest);
  for (let day = first > start ? first : start; day <= end; day = addDays(day, 1)) {
    // A break says nothing about a habit, so its days are left out completely.
    if (!isOpen(data, quest, day)) continue;
    const w = weekday(day), before = { all, timed, dayRate: rate(good, all), partCounts: byPart.map(([g]) => g),
      features: PARTS.map((_, p) => [p === 1 ? 1 : 0, p === 2 ? 1 : 0, w >= 6 ? 1 : 0, rate(recent.filter(Boolean).length, recent.length), rate(...byPart[p]), rate(...byDay[w]), Math.min(run, 14) / 14]) };
    visit(day, before);
    if (!observed.has(day)) continue;
    const c = completion(data, quest.id, day), done = c?.done === true;
    all++; byDay[w][1]++; if (done) { good++; byDay[w][0]++; }
    recent.push(done); if (recent.length > 7) recent.shift();
    run = done ? run + 1 : 0;
    if (!done) byPart.forEach((p) => p[1]++);
    else if (usable(c.at)) { timed++; const at = partOf(c.at); byPart.forEach((p, i) => { if (i <= at) p[1]++; if (i === at) p[0]++; }); }
  }
}
/** Labelled rows up to yesterday. Today isn't over, so it can't be a miss yet. */
export function habitRows(data, today) {
  const rows = [], start = firstTimedDay(data);
  if (!start) return rows;
  const oldest = addDays(today, -WINDOW), observed = observedDays(data);
  for (const quest of data.quests) {
    if (quest.archived) continue;
    walk(quest, data, observed, oldest, addDays(today, -1), (day, before) => {
      if (before.all < 3 || day < start || !observed.has(day)) return;
      const c = completion(data, quest.id, day), done = c?.done === true;
      // Ticked later from memory: it was done, but nobody knows when.
      if (done && !usable(c.at)) return;
      const at = done ? partOf(c.at) : PARTS.length;
      before.features.forEach((x, p) => { if (p <= at) rows.push({ day, x, y: p === at ? 1 : 0, simple: x[4] }); });
    });
  }
  return rows.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}
const counts = (rows) => { const yes = rows.filter((r) => r.y).length; return { yes, no: rows.length - yes, least: Math.min(yes, rows.length - yes) }; };
function fit(rows) {
  const X = rows.map((r) => r.x), scaler = fitScaler(X), { weights, bias, losses } = trainLogistic(X.map((x) => scale(x, scaler)), rows.map((r) => r.y));
  return { weights, bias, scaler, finalLoss: losses.at(-1), steps: losses.length };
}
const predict = (fitted, x) => chanceOf(fitted, scale(x, fitted.scaler));

/**
 * Trains on the older three quarters and scores on the newest quarter, against the plain rate of that habit in that part of the day.
 * Only a model that wins there is used, retrained on everything.
 */
export function trainHabitModel(data, today) {
  const rows = habitRows(data, today), days = new Set(rows.map((r) => r.day)).size, base = { features: HABIT_FEATURES, days, need: HABIT_NEEDS.days };
  const fallback = (reason, extra = {}) => ({ ...base, status: 'fallback', reason, observations: { train: rows.length, validation: 0 }, ...extra });
  if (days < HABIT_NEEDS.days || rows.length < HABIT_NEEDS.rows) return fallback('few');
  const { train, validation, cut } = splitByTime(rows);
  if (counts(train).least < HABIT_NEEDS.each || validation.length < HABIT_NEEDS.checked || counts(validation).least < HABIT_NEEDS.checkedEach) return fallback('same');
  const trial = fit(train), y = validation.map((r) => r.y);
  const metrics = { model: classification(validation.map((r) => predict(trial, r.x)), y), baseline: classification(validation.map((r) => r.simple), y) };
  const result = { observations: { train: train.length, validation: validation.length }, cut, metrics };
  if (!(metrics.model.logLoss < metrics.baseline.logLoss * 0.99)) return fallback('lost', result);
  return { ...base, status: 'active', reason: 'won', ...result, ...fit(rows) };
}

/**
 * Today's outlook for one open habit: { status, chance, part }.
 * status: 'model', 'average' (its plain rate) or 'insufficient'. part is when it usually happens, or null if unknown.
 */
export function habitOutlook(model, data, quest, today, nowMinutes = 0, observed = observedDays(data)) {
  let known = null;
  walk(quest, data, observed, addDays(today, -WINDOW), today, (day, before) => { if (day === today) known = before; });
  if (!known || known.all < 3 || isDone(data, quest.id, today)) return { status: 'insufficient', chance: null, part: null, seen: known?.all ?? 0 };
  const most = Math.max(...known.partCounts), usual = known.timed >= 5 ? PARTS[known.partCounts.indexOf(most)].id : null;
  const average = { status: 'average', chance: known.dayRate, part: usual, seen: known.all };
  if (model?.status !== 'active') return average;
  const now = partOf(nowMinutes), chances = known.features.map((x) => predict(model, x));
  // A prediction that isn't a real chance is never shown.
  if (!chances.every((c) => usable(c) && c >= 0 && c <= 1)) return average;
  let open = 1, best = -1, part = null;
  for (let p = now; p < PARTS.length; p++) { const here = open * chances[p]; if (here > best) { best = here; part = PARTS[p].id; } open *= 1 - chances[p]; }
  return { status: 'model', chance: 1 - open, part, seen: known.all };
}
