import { addMonths, monthEnd, monthOf } from './dates.js';

/**
 * A bill is its own record: { id, name, category, amount, day, from, until, skipped }.
 * Payments are ordinary expenses that carry the bill's id, so names can change and months can be missed.
 * 'from' and 'until' are months. A stopped bill keeps its record, because old payments still belong to it.
 */
export const isBillPayment = (expense) => !!expense.billId;
export const isActive = (bill, month) => bill.from <= month && (bill.until === null || month <= bill.until);
export const paymentOf = (state, bill, month) => state.expenses.find((e) => e.billId === bill.id && monthOf(e.day) === month);
export const lastPaid = (state, bill) => state.expenses.reduce((day, e) => (e.billId === bill.id && e.day > (day ?? '') ? e.day : day), null);
export const dueDay = (bill, month) => `${month}-${String(Math.min(bill.day, Number(monthEnd(month).slice(8)))).padStart(2, '0')}`;

/** Every bill running in a month, with 'paid', 'skipped' or 'due'. */
export function billsIn(state, month) {
  return state.bills.filter((b) => isActive(b, month)).map((bill) => ({ bill, due: dueDay(bill, month), payment: paymentOf(state, bill, month) }))
    .map((b) => ({ ...b, status: b.payment ? 'paid' : b.bill.skipped.includes(month) ? 'skipped' : 'due' }))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}
export const pendingBills = (state, month) => billsIn(state, month).filter((b) => b.status === 'due').map(({ bill, due }) => ({ billId: bill.id, note: bill.name, category: bill.category, amount: bill.amount, day: due }));
export const billFrom = (id, e) => ({ id, name: e.note.trim() || e.category, category: e.category, amount: e.amount, day: Number(e.day.slice(8)), from: monthOf(e.day), until: null, skipped: [] });

/** Stops a bill from this month on, or from next month if this month is already paid. */
export function stopBill(state, id, month) {
  return { ...state, bills: state.bills.map((b) => (b.id === id ? { ...b, until: paymentOf(state, b, month) ? month : addMonths(month, -1) } : b)) };
}
/** Takes a payment off its bill. A bill that never had another payment was a mistake, so it goes too. */
export function unlink(state, expenseId) {
  const { billId } = state.expenses.find((e) => e.id === expenseId) ?? {};
  if (!billId) return state;
  const expenses = state.expenses.map((e) => (e.id === expenseId ? { ...e, billId: null } : e));
  return { ...state, expenses, bills: expenses.some((e) => e.billId === billId) ? state.bills : state.bills.filter((b) => b.id !== billId) };
}

/**
 * Before version 3 bills were only a mark on expenses, matched by category and name. This turns them into records.
 * Two payments with the same name in one month were two bills. A bill unpaid for three months is kept as stopped.
 */
export function billsFromMarks(expenses, today) {
  const groups = new Map(), bills = [], link = new Map();
  const key = (e) => `${e.category}|${(e.note ?? '').trim().toLowerCase()}`;
  for (const e of [...expenses].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))) groups.set(key(e), [...(groups.get(key(e)) ?? []), e]);
  let n = 0;
  for (const all of groups.values()) {
    const marked = all.filter((e) => e.recurring);
    if (!marked.length) continue;
    const seen = {}, slots = [];
    for (const e of marked) { const month = monthOf(e.day), slot = seen[month] = (seen[month] ?? -1) + 1; (slots[slot] ??= []).push(e); }
    for (const payments of slots) {
      const last = payments.at(-1), bill = { ...billFrom(`bill-${++n}`, { ...last, note: last.note ?? '' }), from: monthOf(payments[0].day) };
      // Taking the mark off the latest payment was how a bill was stopped.
      if (!all.at(-1).recurring || monthOf(last.day) < addMonths(monthOf(today), -3)) bill.until = monthOf(last.day);
      bills.push(bill);
      for (const e of payments) link.set(e, bill.id);
    }
  }
  return { bills, expenses: expenses.map((e) => { const { recurring, ...rest } = e; return { ...rest, billId: link.get(e) ?? null }; }) };
}
