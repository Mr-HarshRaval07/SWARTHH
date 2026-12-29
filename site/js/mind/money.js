import { byCategory, daysToCheck, isTracked, monthPlan } from '../domain/budgetEngine.js';
import { pendingBills } from '../domain/bills.js';
import { addDays, monthOf } from '../domain/dates.js';
import { FLEXIBLE } from '../domain/financeEngine.js';

/** Money suggestions are about knowing and planning. They never say to skip food, medicine, transport, study or bills. */
export function moneyAdvice({ state, today, nowMinutes, forecast, cash }) {
  const out = [], focus = state.person.focus === 'money' ? 12 : 0, add = (r) => out.push({ kind: 'money', minutes: 2, basis: 'rule', time: null, ...r, score: r.score + focus });
  const bill = pendingBills(state, monthOf(today)).find((b) => b.day <= addDays(today, 2));
  if (bill) add({ id: `bill:${bill.billId}`, title: `Check your bill: ${bill.note}`, why: bill.day < today ? 'Its usual date has passed and no payment is logged.' : 'Its usual date is close.', from: `The bill you saved: ${cash(bill.amount)}, around the ${Number(bill.day.slice(8))}.`, score: 58, action: { label: 'Open', do: 'go', data: { to: 'money' } } });
  if (daysToCheck(state, today).length) return out;
  if (nowMinutes >= 1080 && state.settings.budget && !isTracked(state, today)) add({ id: 'log', title: "Log today's spending", why: 'Nothing is logged for today yet. A no-spend day counts too.', from: "Today's records.", score: 42, action: { label: 'Add', do: 'expense', data: {} } });
  if (forecast?.over > 0 && forecast.status !== 'insufficient') {
    const flexible = byCategory(monthPlan(state, monthOf(today)).daily).find(([c]) => FLEXIBLE.includes(c));
    add({ id: 'forecast', title: 'Plan the rest of the month', minutes: 5, basis: forecast.status, why: `At your current rate, you may spend about ${cash(forecast.value)} by the end of this month. That is ${cash(forecast.over)} over your budget.`,
      from: `${forecast.status === 'model' ? 'The budget model' : 'Your average so far'}${flexible ? `. The most flexible part is ${flexible[0]}, at ${cash(flexible[1])}` : ''}. Food, medicine, transport and bills come first.`, score: 46, action: { label: 'Look', do: 'go', data: { to: 'money' } } });
  }
  return out;
}
