import { monthOf } from '../domain/dates.js';
import { budgetToday, burnRate, byCategory, inMonth, monthPlan, pendingBills, total } from '../domain/budgetEngine.js';
import { ICON, badge, button, dateText, dayText, esc } from './common.js';
import { burnText } from './today.js';

function forecastCard({ state, cash, forecast }) {
  const f = forecast, pct = Math.round(f.improvement * 100), over = state.settings.budget && f.value > state.settings.budget;
  const why = { model: `Closer than a simple average when tested on your past weeks${pct >= 1 ? `, by ${pct}%` : ''}.`,
    average: f.reason === 'learning' ? `The trained model starts at ${f.need} days. You have ${f.have}.` : 'The trained model did no better than an average on your past weeks, so the average is used.',
    insufficient: `Needs ${f.need} days of expenses. You have ${f.have}.` }[f.status];
  return `<section class="card stack"><div class="row wrap"><h2>Month-end forecast</h2>${badge(f.status)}</div>${f.status === 'insufficient' ? '' : `<p class="total num ${over ? 'over' : ''}">${cash(f.value)}</p>${state.settings.budget ? `<p>${over ? `${cash(f.value - state.settings.budget)} over budget` : `${cash(state.settings.budget - f.value)} under budget`}</p>` : ''}`}<p class="muted small">${why}</p></section>`;
}
export function moneyScreen(ctx) {
  const { state, today, month, cash, unusual } = ctx, current = month === monthOf(today), items = inMonth(state, month), spent = total(items), budget = state.settings.budget;
  const plan = monthPlan(state, month), pending = current ? pendingBills(state, month) : [], days = [...new Set(items.map((e) => e.day))].sort().reverse(), left = budget - spent, day = budgetToday(state, today);
  return `<header class="full row"><h1>Money</h1>${button('Add expense', 'expense', { cls: 'accent' })}</header>
  <div class="full row month"><button class="icon" data-do="month" data-by="-1" data-k="m-" aria-label="Previous month">${ICON.back}</button><h2>${dateText(`${month}-01`, { month: 'long', year: 'numeric' })}</h2><button class="icon" data-do="month" data-by="1" data-k="m+" aria-label="Next month" ${current ? 'disabled' : ''}>${ICON.next}</button></div>
  <div class="stack column"><section class="card stack"><div class="row"><div><p class="muted small">Spent</p><p class="total num">${cash(spent)}</p></div>${button(budget ? 'Edit budget' : 'Set budget', 'budget')}</div>
    ${budget ? `<div class="meter ${left < 0 ? 'full-up' : ''}"><i style="width:${Math.min(100, spent / budget * 100)}%"></i></div><p class="num ${left < 0 ? 'over' : 'muted'}">${left < 0 ? `${cash(-left)} over ${cash(budget)}` : `${cash(left)} left of ${cash(budget)}`}</p>
      ${current ? `<p>Safe to spend each day: <strong class="num">${cash(day.allowance)}</strong>${plan.paid + plan.pending ? `<br><span class="muted small">After setting aside ${cash(plan.paid + plan.pending)} for monthly bills.</span>` : ''}</p>${burnText(burnRate(state, today), cash, today)}` : ''}` : '<p class="muted">A budget gives you a safe amount for each day.</p>'}</section>
    ${pending.length ? `<section class="card stack"><h2>Bills still to come</h2><ul class="plain">${pending.map((b, i) => `<li class="row"><span class="grow">${esc(b.note || b.category)}<br><span class="muted small">Around ${dateText(b.day, { day: 'numeric', month: 'long' })}</span></span><span class="num">${cash(b.amount)}</span>${button('Paid', 'payBill', { data: { index: i }, key: `b${i}` })}</li>`).join('')}</ul></section>` : ''}
    ${current ? forecastCard(ctx) : ''}
    ${items.length ? `<section class="card stack"><h2>Where it went</h2>${byCategory(items).map(([c, n]) => `<div style="--c:var(--${c.toLowerCase()})"><div class="row"><span class="dot">${c}</span><span class="num">${cash(n)}</span></div><div class="meter tint"><i style="width:${n / spent * 100}%"></i></div></div>`).join('')}</section>` : ''}</div>
  <div class="stack column">${days.length ? days.map((d) => { const list = items.filter((e) => e.day === d); return `<section class="stack tight"><div class="row"><h3>${dayText(d, today)}</h3><span class="muted num">${cash(total(list))}</span></div><ul class="list">${list.map((e) => { const flag = unusual.flags.get(e.id); return `<li><button class="item" data-do="expense" data-id="${esc(e.id)}" data-k="x${esc(e.id)}"><span class="grow">${esc(e.note || e.category)}<br><span class="muted small dot" style="--c:var(--${e.category.toLowerCase()})">${e.category}${e.recurring ? ' · monthly bill' : ''}</span>${flag ? `<br><span class="due small">Unusual. ${e.category} is usually about ${cash(flag.usual)}</span>` : ''}</span><span class="num">${cash(e.amount)}</span></button></li>`; }).join('')}</ul></section>`; }).join('') : '<p class="muted">No expenses this month.</p>'}
    <section class="card stack"><h2>Checks and exports</h2><p class="small">Unusual expenses: ${badge(unusual.status)}<br><span class="muted">${{ model: "Compared with each category's typical amount.", average: 'Flags anything over 3 times the category average.', insufficient: `Needs ${unusual.need} everyday expenses. You have ${unusual.have}.` }[unusual.status]}</span></p>
      <div class="row wrap start">${button('Export CSV', 'csv')}${button('Export JSON', 'backup')}</div></section></div>`;
}
