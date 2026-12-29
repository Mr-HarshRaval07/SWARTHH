import { addDays, addMonths, daysBetween, monthEnd, monthOf } from './dates.js';
import { XP, payTo } from './xpEngine.js';

export const CATEGORIES = ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Study', 'Fun', 'Other'];
/** All use two decimals, so every amount is stored in hundredths. */
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'SGD'];
const REGION = { IN: 'INR', US: 'USD', GB: 'GBP', AE: 'AED', AU: 'AUD', CA: 'CAD', SG: 'SGD', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR', AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR' };
export function defaultCurrency(locale, timeZone = '') {
  // Many people in India keep their phone in US English, so the clock is the better clue.
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') return 'INR';
  try { return REGION[new Intl.Locale(locale).region] ?? 'INR'; } catch { return 'INR'; }
}

/** Estimates are shown in whole currency units, so they don't look more exact than they are. */
export const roughly = (minor) => Math.round(minor / 100) * 100;
export const total = (expenses) => expenses.reduce((t, e) => t + e.amount, 0);
export const inMonth = (state, month) => state.expenses.filter((e) => monthOf(e.day) === month);

const billKey = (e) => `${e.category}|${e.note.trim().toLowerCase()}`;
/** Monthly bills logged last month but not yet this month. Turning off "repeats monthly" on the latest one stops it. */
export function pendingBills(state, month) {
  const paid = new Set(inMonth(state, month).map(billKey)), latest = new Map();
  for (const e of inMonth(state, addMonths(month, -1)).sort((x, y) => (x.day < y.day ? -1 : 1))) latest.set(billKey(e), e);
  const last = Number(monthEnd(month).slice(8));
  return [...latest.values()].filter((e) => e.recurring && !paid.has(billKey(e)))
    .map((e) => ({ note: e.note, category: e.category, amount: e.amount, day: `${month}-${String(Math.min(Number(e.day.slice(8)), last)).padStart(2, '0')}` }));
}

/**
 * Bills are set aside for the whole month, paid or not, so paying rent never makes that one day look like a failure.
 * Everything else is day-to-day spending.
 */
export function monthPlan(state, month) {
  const items = inMonth(state, month), daily = items.filter((e) => !e.recurring);
  const paid = total(items.filter((e) => e.recurring)), pending = total(pendingBills(state, month));
  return { budget: state.settings.budget, paid, pending, daily, forDaily: state.settings.budget - paid - pending };
}
/** Day-to-day money left at the start of a day, shared equally by the days left in the month, that day included. */
export function safeAllowance(state, day) {
  const plan = monthPlan(state, monthOf(day)), before = total(plan.daily.filter((e) => e.day < day));
  return Math.max(0, Math.floor((plan.forDaily - before) / (daysBetween(day, monthEnd(monthOf(day))) + 1)));
}
export function budgetToday(state, day) {
  const allowance = safeAllowance(state, day), spent = total(state.expenses.filter((e) => e.day === day && !e.recurring));
  return { set: state.settings.budget > 0, allowance, spent, left: allowance - spent, tracked: isTracked(state, day) };
}
/** Compares this month's daily pace with what the budget can carry. */
export function burnRate(state, today) {
  if (!state.settings.budget) return { status: 'none' };
  const plan = monthPlan(state, monthOf(today)), spent = total(plan.daily), left = plan.forDaily - spent;
  if (left < 0) return { status: 'over', by: -left };
  const elapsed = Number(today.slice(8)), rate = spent / elapsed;
  if (elapsed < 3) return { status: 'early' };
  const lasts = rate ? Math.floor(left / rate) : Infinity;
  return lasts < daysBetween(today, monthEnd(monthOf(today))) ? { status: 'fast', rate: roughly(rate), runsOut: addDays(today, lasts + 1) } : { status: 'ok', rate: roughly(rate) };
}
export function byCategory(expenses) {
  const totals = new Map();
  for (const e of expenses) totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
  return [...totals].sort((a, b) => b[1] - a[1]);
}

/** Tracked means an expense was entered on the day itself, or the day was marked as no-spend. Ignoring money earns nothing. */
export const isTracked = (state, day) => state.noSpend[day] === true || state.expenses.some((e) => e.day === day && e.createdDay === day);

/**
 * Budget XP is decided once, after the day ends. The verdict is stored with the numbers it used,
 * so later edits to old expenses change reports but can never re-award or take back XP.
 */
export function settleBudgetDays(state, today) {
  const open = new Set([...Object.keys(state.noSpend), ...state.expenses.filter((e) => e.day === e.createdDay).map((e) => e.day)]);
  let next = state;
  for (const day of [...open].sort()) {
    if (day >= today || next.budgetDays[day] || !isTracked(next, day)) continue;
    const { set, allowance, spent } = budgetToday(next, day);
    // Closed with no verdict, so setting a budget later can't pay out for old days.
    if (!set) { next = { ...next, budgetDays: { ...next.budgetDays, [day]: { allowance: 0, spent, kept: false, noBudget: true } } }; continue; }
    const kept = spent <= allowance;
    next = { ...next, budgetDays: { ...next.budgetDays, [day]: { allowance, spent, kept } } };
    if (kept) next = payTo(next, day, 'budget', XP.budget);
  }
  return next;
}

/** "1,250.5" becomes 125050. Null unless it is a plain positive amount. */
export function parseAmount(text) {
  const clean = String(text).trim().replaceAll(',', '');
  if (!/^(\d{1,10}(\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return null;
  const [whole, part = ''] = clean.split('.');
  return Number(whole || 0) * 100 + Number(part.padEnd(2, '0')) || null;
}
export function money(minor, currency, locale) {
  const digits = minor % 100 ? 2 : 0;
  // Rupees always group as lakh and crore, whatever language the browser uses.
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : locale, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / 100);
}
export const editable = (minor) => (minor ? (minor / 100).toFixed(minor % 100 ? 2 : 0) : '');
