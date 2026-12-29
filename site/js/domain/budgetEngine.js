import { addDays, daysBetween, monthEnd, monthOf } from './dates.js';
import { isBillPayment, pendingBills } from './bills.js';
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

/**
 * Bills are set aside for the whole month, paid or not, so paying rent never makes that one day look like a failure.
 * Everything else is day-to-day spending.
 */
export function monthPlan(state, month) {
  const items = inMonth(state, month), daily = items.filter((e) => !isBillPayment(e));
  const paid = total(items.filter(isBillPayment)), pending = total(pendingBills(state, month));
  return { budget: state.settings.budget, paid, pending, daily, forDaily: state.settings.budget - paid - pending };
}
/** Day-to-day money left at the start of a day, shared equally by the days left in the month, that day included. */
export function safeAllowance(state, day) {
  const plan = monthPlan(state, monthOf(day)), before = total(plan.daily.filter((e) => e.day < day));
  return Math.max(0, Math.floor((plan.forDaily - before) / (daysBetween(day, monthEnd(monthOf(day))) + 1)));
}
export function budgetToday(state, day) {
  const allowance = safeAllowance(state, day), spent = total(state.expenses.filter((e) => e.day === day && !isBillPayment(e)));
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

/** Forgotten spending can be added for a week. After that a day closes by itself. */
const WAIT = 7;
const isWaiting = (state, day, today) => day >= addDays(today, -WAIT) && !(state.budgetChecked && day <= state.budgetChecked);
/** Past days whose budget result waits for the user to say that everything is in. Oldest first. */
export function daysToCheck(state, today) {
  if (!state.settings.budget) return [];
  const days = new Set([...Object.keys(state.noSpend), ...state.expenses.filter((e) => e.day === e.createdDay).map((e) => e.day)]);
  return [...days].filter((day) => day < today && !state.budgetDays[day] && isWaiting(state, day, today) && isTracked(state, day)).sort();
}

/**
 * Budget XP is decided once, after the day ends and the user has closed it. The verdict is stored with the numbers it used,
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
    if (isWaiting(next, day, today)) continue;
    const kept = spent <= allowance;
    next = { ...next, budgetDays: { ...next.budgetDays, [day]: { allowance, spent, kept } } };
    if (kept) next = payTo(next, day, 'budget', XP.budget);
  }
  return next;
}

/** Rupees always group as lakh and crore, whatever language the browser uses. Typing and display follow the same rule. */
export const amountLocale = (currency, language) => (currency === 'INR' ? 'en-IN' : language);
const GROUPED = /^[1-9]\d{0,2}(,\d{3})+$|^[1-9]\d?(,\d{2})*,\d{3}$/;
/**
 * Reads a typed amount into hundredths: { minor } when it is certain, { unclear: true } when it could mean two things.
 * With both signs, the last one is the decimal sign. One sign before 1 or 2 digits is a decimal sign.
 * One sign before 3 digits is only read as thousands when that is how this locale writes them.
 */
export function readAmount(text, locale = 'en-IN') {
  const clean = String(text).replace(/[\s\u00a0\u202f]/g, '').replace(/^[₹$€£]|[₹$€£]$/g, '');
  const minor = (whole, part = '') => { const n = Number(whole || 0) * 100 + Number(part.padEnd(2, '0')); return whole.length <= 10 && n > 0 ? { minor: n } : { minor: null }; };
  if (!/^[\d.,]*\d[\d.,]*$/.test(clean)) return { minor: null };
  const last = Math.max(clean.lastIndexOf('.'), clean.lastIndexOf(','));
  if (last < 0) return minor(clean);
  const sign = clean[last], other = sign === ',' ? '.' : ',', whole = clean.slice(0, last), part = clean.slice(last + 1);
  const thousands = (s, by) => GROUPED.test(by === ',' ? s : s.replaceAll('.', 'x').replaceAll(',', '.').replaceAll('x', ','));
  if (whole.includes(other)) return part.length <= 2 && !whole.includes(sign) && thousands(whole, other) ? minor(whole.replaceAll(other, ''), part) : { minor: null, unclear: true };
  if (whole.includes(sign)) return thousands(clean, sign) ? minor(clean.replaceAll(sign, '')) : { minor: null, unclear: true };
  if (part.length <= 2) return minor(whole, part);
  const groups = new Intl.NumberFormat(locale, { useGrouping: true }).formatToParts(1234567).find((p) => p.type === 'group')?.value;
  return part.length === 3 && groups === sign && thousands(clean, sign) ? minor(whole + part) : { minor: null, unclear: true };
}
export const parseAmount = (text, locale) => readAmount(text, locale).minor;
export function money(minor, currency, locale) {
  const digits = minor % 100 ? 2 : 0;
  return new Intl.NumberFormat(amountLocale(currency, locale), { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / 100);
}
/** An amount to edit, in plain digits that readAmount reads back the same in every locale. */
export const editable = (minor) => (minor ? (minor / 100).toFixed(minor % 100 ? 2 : 0) : '');
