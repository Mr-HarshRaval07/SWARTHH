import { completion, isDone, isDue, isTimed, surpriseFor } from '../domain/quests.js';
import { DAILY_MAX, XP, habitRewards, progress, xpOn } from '../domain/xpEngine.js';
import { bossView, damageLog } from '../domain/bossEngine.js';
import { budgetToday, burnRate, daysToCheck } from '../domain/budgetEngine.js';
import { reminderStatus, waiting } from '../domain/reminders.js';
import { timeLeft } from '../domain/timer.js';
import { view } from '../domain/session.js';
import { bigClock } from './timer.js';
import { WEEKDAYS, weekday } from '../domain/dates.js';
import { ICON, TINT, badge, button, countdown, dateText, esc } from './common.js';
import { insightCards, mindCard } from './mind.js';
import { cheer, goodMemory, winsToday } from '../domain/encourage.js';

const SOURCE = { workout: 'Workout', reading: 'Reading', meditation: 'Meditation', habit: 'Habits', surprise: 'Surprise quest', budget: 'Budget kept' };
export const burnText = (rate, cash, today) => ({
  none: '', early: '<p class="muted">Pace appears after 3 days of the month.</p>',
  ok: `<p class="good">On pace. You're averaging ${cash(rate.rate)} a day.</p>`,
  fast: `<p class="over">Spending too fast. At ${cash(rate.rate)} a day, the budget runs out on ${rate.runsOut ? dateText(rate.runsOut, { day: 'numeric', month: 'long' }) : ''}.</p>`,
  over: `<p class="over">Over this month's budget by ${cash(rate.by)}.</p>`,
}[rate.status]);

/** The eyes close as HP falls, and cross out on defeat. */
function monster(boss) {
  const share = boss.left / boss.hp, open = Math.max(1.5, 7 * share);
  const eye = (x) => boss.defeated ? `<path d="M${x - 5} 33l10 10M${x + 5} 33l-10 10" stroke="#1e1b4b" stroke-width="3"/>` : `<ellipse cx="${x}" cy="38" rx="7" ry="${open}" fill="#fff" stroke="none"/><circle cx="${x}" cy="38" r="${Math.min(3, open)}" fill="#1e1b4b" stroke="none"/>`;
  return `<svg class="monster ${boss.defeated ? 'beaten' : ''}" style="animation-delay:-${Date.now() % 3200}ms" viewBox="0 0 80 80" aria-hidden="true"><path d="M14 72V36L8 14l16 8a30 30 0 0 1 32 0l16-8-6 22v36l-9-7-8 7-9-7-9 7-8-7z" fill="var(--boss)" stroke="none"/>${eye(29)}${eye(51)}<path d="${share > .5 ? 'M28 56l4-4 4 4 4-4 4 4 4-4 4 4' : 'M30 57q10-7 20 0'}" stroke="#1e1b4b" stroke-width="3"/></svg>`;
}
function bossCard(state, today) {
  const boss = bossView(state, today), log = damageLog(state, boss.monday).reduce((m, e) => m.set(`${e.day}|${e.source}`, (m.get(`${e.day}|${e.source}`) ?? 0) + e.xp), new Map());
  const rows = [...log].filter(([, xp]) => xp > 0).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return `<section class="card stack"><div class="row start">${monster(boss)}<div class="grow"><p class="muted small">Boss of the week, until Sunday</p><h2>${esc(boss.name)}</h2>
    <p class="num">${boss.defeated ? `Defeated. +${XP.boss} XP.` : `<span data-n="${boss.left}">${boss.left}</span> of ${boss.hp} HP left`}</p>${boss.locked ? '' : '<p class="muted small">Health follows your quest plan until the end of the first day you land a hit.</p>'}</div></div>
    <div class="hp" role="img" aria-label="${boss.dealt} damage dealt of ${boss.hp}">${boss.perDay.filter((d) => d.xp).map((d) => `<i style="flex:${d.xp}">${d.xp / Math.max(boss.hp, boss.dealt) > 0.09 ? WEEKDAYS[weekday(d.day) - 1] : ''}</i>`).join('')}${boss.left ? `<b style="flex:${boss.left}"></b>` : ''}</div>
    <details id="damage"><summary>Damage log</summary>${rows.length ? `<ul class="plain">${rows.map(([key, xp]) => `<li class="row"><span>${dateText(key.slice(0, 10), { weekday: 'short' })}, ${SOURCE[key.slice(11)]}</span><span class="num">−${xp} HP</span></li>`).join('')}</ul>` : '<p class="muted">No hits yet this week. Every 1 XP deals 1 damage.</p>'}</details></section>`;
}
export function questControl(state, q, today, now) {
  const done = isDone(state, q.id, today), c = completion(state, q.id, today), data = { id: q.id };
  if (q.type === 'workout') return done ? '' : `<a class="btn" href="#train">${state.workout ? 'Continue' : 'Open'}</a>`;
  if (q.type === 'count') return `<span class="counter">${button('−', 'count', { data: { ...data, by: -1 }, key: `c-${q.id}`, attrs: `aria-label="One less, ${esc(q.name)}" ${c?.count ? '' : 'disabled'}` })}<span class="num">${c?.count ?? 0}/${q.target}</span>${button('+', 'count', { data: { ...data, by: 1 }, key: `c+${q.id}`, attrs: `aria-label="One more, ${esc(q.name)}"` })}</span>`;
  if (state.timer?.questId === q.id && timeLeft(state, now) <= 0) return `<span class="counter"><span class="small">Time's up</span>${button('Count it', 'timerStop', { cls: 'accent', key: `s${q.id}`, attrs: `aria-label="Count it, ${esc(q.name)}"` })}${button("Don't count", 'timerDrop', { key: `d${q.id}` })}</span>`;
  if (state.timer?.questId === q.id) { const paused = state.timer.startedAt === null; return `<span class="counter"><b class="num" id="left">${countdown(timeLeft(state, now))}</b>${button(paused ? 'Resume' : 'Pause', paused ? 'timerStart' : 'timerPause', { data, key: `p${q.id}` })}${button('Finish', 'timerStop', { key: `s${q.id}`, attrs: `aria-label="Finish and save whole minutes, ${esc(q.name)}"` })}${button('Cancel', 'timerDrop', { key: `d${q.id}`, cls: 'link small' })}</span>`; }
  return isTimed(q) ? button(done ? 'More' : c?.minutes ? 'Continue' : 'Start', 'timerStart', { data, key: `p${q.id}`, attrs: `aria-label="Start timer, ${esc(q.name)}"` }) : '';
}
function questRow(state, q, today, now, nowMinutes, risky) {
  const done = isDone(state, q.id, today), status = reminderStatus(state, q, today, nowMinutes), c = completion(state, q.id, today);
  const notes = [q.type === 'count' && esc(q.unit), isTimed(q) && `${c?.minutes ?? 0} of ${q.target} min`,
    { due: `<span class="due">Due since ${q.reminder}</span>`, overdue: `<span class="over">Overdue since ${q.reminder}</span>`, later: `At ${q.reminder}` }[status], risky && '<span class="due">Easy to miss today</span>'].filter(Boolean).join(' · ');
  const label = `<span class="grow"><span class="name">${esc(q.name)}</span>${notes ? `<br><span class="muted small num">${notes}</span>` : ''}</span>`, tick = `<span class="tick">${ICON.tick}</span>`;
  return q.type === 'habit' ? `<li style="--c:var(--${TINT[q.type]})"><button class="item" data-do="tick" data-id="${esc(q.id)}" data-day="${today}" data-k="t${esc(q.id)}" aria-pressed="${done}">${tick}${label}</button></li>`
    : `<li style="--c:var(--${TINT[q.type]})" data-q="${esc(q.id)}" class="item ${done ? 'done' : ''}">${tick}${label}${questControl(state, q, today, now)}</li>`;
}

/** Says out loud that only the first few habits a day earn XP. */
function rewardNote(state, today) {
  const { earned, left, done } = habitRewards(state, today);
  return `<p class="muted small" id="rewards">Habit rewards today: <strong class="num">${earned} of ${XP.habitsPerDay}</strong> earned, ${left ? `${left} left` : 'none left'}, ${XP.habit} XP each. ${done > XP.habitsPerDay ? 'Your extra habits still count for streaks.' : 'More habits than that still count for streaks.'}</p>`;
}
/** Asks about forgotten spending before a day's budget result becomes final. */
function checkCard(state, today, cash) {
  const day = daysToCheck(state, today)[0];
  if (!day) return '';
  const { allowance, spent } = budgetToday(state, day), name = dateText(day, { weekday: 'long' });
  return `<section class="card alert full stack" id="check"><h2>Anything to add for ${name}?</h2><p>You logged ${cash(spent)}, and the safe amount was ${cash(allowance)}. Once you close the day, its budget result is final.</p>
    <div class="row wrap start">${button('Nothing to add, close the day', 'closeDay', { data: { day }, cls: 'accent' })}${button('Add an expense', 'expense', { data: { day } })}</div></section>`;
}
function backupCard({ last, days, level, ask }) {
  if (!ask) return '';
  return `<section class="card alert full stack" id="backup"><h2>${level === 'late' ? 'Your data has no recent backup' : 'Time to save a backup'}</h2>
    <p>${last ? `Your last one was ${days} days ago, on ${dateText(last, { day: 'numeric', month: 'long' })}.` : "You haven't saved one yet."} Your data is only in this browser. If the browser clears it, a backup file is the only way to get it back.</p>
    <div class="row wrap start">${button('Save backup', 'backup', { cls: 'accent' })}${button('Later', 'backupLater')}</div></section>`;
}
/** Something good on every visit: what is already done, a kind line, and an earlier good moment only when the user asks for it. */
function winsCard(state, today) {
  const wins = winsToday(state, today), memory = goodMemory(state, today);
  return `<section class="card full stack tight" id="wins"><h2>${ICON.star} ${wins.length ? "Today's wins" : 'A good place to start'}</h2>${wins.length ? `<ul class="wins">${wins.map((x) => `<li>${ICON.tick}${esc(x)}</li>`).join('')}</ul>` : ''}<p>${esc(cheer(state, today))}</p>${memory ? `<details id="good-moment"><summary>Show a good moment I wrote down</summary><p>“${esc(memory.text)}”<br><span class="muted small">${dateText(memory.day, { day: 'numeric', month: 'long' })}</span></p></details>` : ''}</section>`;
}
const hello = (m) => (m < 300 ? 'Hello' : m < 720 ? 'Good morning' : m < 1020 ? 'Good afternoon' : 'Good evening');
const LINES = { gentle: 'One small step is enough today.', direct: "Let's make today count." };
export function todayScreen(ctx) {
  const { state, today, now, nowMinutes, cash, outlooks, backup } = ctx;
  const p = progress(state), due = state.quests.filter((q) => isDue(q, today)), late = waiting(state, today, nowMinutes)[0];
  const money = budgetToday(state, today), verdict = Object.keys(state.budgetDays).filter((d) => !state.budgetDays[d].noBudget).sort().at(-1);
  const looks = due.map((q) => outlooks.get(q.id)).filter((o) => o && o.chance !== null), risky = new Set(due.filter((q) => (outlooks.get(q.id)?.chance ?? 1) < 0.5).map((q) => q.id)), surprise = state.surprises[today] === true;
  // MIND's first card already says it, so the reminder isn't shown twice.
  const repeated = late && ctx.mind.items[0]?.action.data?.id === late.quest.id;
  return `<header class="full hello"><span class="sunny">${nowMinutes >= 300 && nowMinutes < 1080 ? ICON.sun : ICON.moon}</span><div><h1>${hello(nowMinutes)}${state.person.name ? `, ${esc(state.person.name)}` : ''}</h1><p class="muted">${dateText(today, { weekday: 'long', day: 'numeric', month: 'long' })}. ${LINES[state.person.style]}</p></div></header>
  ${late && !repeated ? `<section class="card alert full row wrap"><p class="grow"><strong>${esc(late.quest.name)}</strong> ${late.status === 'due' ? 'is due' : 'is overdue'}. It was set for ${late.quest.reminder}.</p>
    <span class="counter">${late.quest.type === 'habit' ? button('Done', 'tick', { data: { id: late.quest.id, day: today }, cls: 'accent' }) : late.quest.type === 'count' ? '' : late.quest.type === 'workout' ? '<a class="btn accent" href="#train">Open</a>' : state.timer?.questId === late.quest.id ? '' : button('Start', 'timerStart', { data: { id: late.quest.id }, cls: 'accent' })}${button('Add to calendar', 'ics', { data: { id: late.quest.id } })}</span></section>` : ''}
  ${checkCard(state, today, cash) || (state.demo ? '' : backupCard(backup))}
  ${state.session ? `<a class="card alert full row" id="running" href="#${state.session.kind === 'meditation' ? 'meditate' : 'timer'}"><span class="grow"><strong>${esc(state.session.title)}</strong> ${view(state.session, now).done ? 'has ended' : state.session.startedAt === null ? 'is paused' : 'is running'}</span><span class="num" data-session-clock>${bigClock(state.session, now)}</span></a>` : ''}
  ${mindCard(ctx)}
  ${winsCard(state, today)}
  <nav class="quick full" aria-label="Quick access"><a href="#reset">${ICON.reset}<span><strong>RESET</strong>Take a break</span></a><a href="#health">${ICON.heart}<span><strong>Health</strong>BMI and recovery</span></a><a href="#goals">${ICON.goals}<span><strong>Goals</strong>Keep going</span></a><a href="#meditate">${ICON.sit}<span><strong>Meditate</strong>1 to 30 minutes</span></a><a href="#timer">${ICON.run}<span><strong>Timer</strong>Run, study, read</span></a><a href="#life">${ICON.life}<span><strong>My Life</strong>What matters to me</span></a><a href="#code">${ICON.code}<span><strong>Daily Code</strong>Small lessons</span></a><a href="#mind">${ICON.mind}<span><strong>My week</strong>Looking back</span></a></nav>
  <section class="hero full"><div class="row"><div><p class="muted">Level</p><p class="big num" data-n="${p.level}">${p.level}</p></div><div class="rank r-${p.rank}" aria-label="Rank ${p.rank}">${p.rank}</div></div>
    <div><div class="meter gold"><i style="width:${p.into / p.needed * 100}%"></i></div><p class="row small num under"><span>${p.needed - p.into} XP to level ${p.level + 1}</span><span class="muted">${Math.max(0, xpOn(state, today) - xpOn(state, today, 'boss'))} of ${DAILY_MAX} XP today</span></p></div></section>
  <div class="stack column"><section class="stack"><div class="row"><h2>Today's quests</h2><span class="muted num">${due.length ? `${due.filter((q) => isDone(state, q.id, today)).length} of ${due.length}` : ''}</span></div>
    ${due.length ? `<ul class="list">${due.map((q) => questRow(state, q, today, now, nowMinutes, risky.has(q.id))).join('')}</ul>${due.some((q) => q.type === 'habit' || q.type === 'count') ? rewardNote(state, today) : ''}
      <p class="muted small">Easy-to-miss warnings: ${badge(looks.some((o) => o.status === 'model') ? 'model' : looks.length ? 'average' : 'insufficient')}</p>`
    : state.quests.some((q) => !q.archived) ? '<p class="card muted">A rest day. Nothing is scheduled, and your streaks are safe.</p>'
    : `<div class="card stack"><p>Start with a few quests, then change them to suit you.</p><div class="row wrap start">${button('Add starter quests', 'starter', { cls: 'accent' })}${button('Create my own', 'quest')}${state.demo ? '' : button('See a demo', 'seeDemo')}</div></div>`}</section>
    <section class="stack"><h2>Surprise quest</h2><ul class="list"><li style="--c:var(--surprise)"><button class="item" data-do="surprise" data-k="surprise" aria-pressed="${surprise}"><span class="tick">${ICON.tick}</span><span class="grow name">${esc(surpriseFor(today))}</span><span class="num muted">+${XP.surprise}</span></button></li></ul></section></div>
  <div class="stack column">${bossCard(state, today)}
    <section class="card stack"><div class="row"><h2>Money today</h2>${button('Add expense', 'expense', { cls: 'accent' })}</div>
    ${money.set ? `<div class="pair"><div><p class="muted small">Safe to spend</p><p class="total num ${money.left < 0 ? 'over' : ''}">${cash(Math.max(0, money.left))}</p></div><div><p class="muted small">Spent of ${cash(money.allowance)}</p><p class="total num">${cash(money.spent)}</p></div></div>
      ${money.left < 0 ? `<p class="over">${cash(-money.left)} over today's allowance.</p>` : ''}${burnText(burnRate(state, today), cash, today)}
      <p class="muted small">${money.tracked ? `Finish the day within ${cash(money.allowance)} to earn +${XP.budget} XP. Tomorrow you can add anything you forgot before it counts.` : `Log an expense or mark a no-spend day to be in for +${XP.budget} XP.`}</p>
      ${money.spent === 0 ? button(state.noSpend[today] ? 'No-spend day marked. Undo' : 'I spent nothing today', 'noSpend', { key: 'nospend' }) : ''}
      ${verdict ? `<p class="muted small">${dateText(verdict, { weekday: 'long' })}: ${state.budgetDays[verdict].kept ? `within budget, +${XP.budget} XP.` : 'over the allowance, no XP.'}</p>` : ''}`
    : `<p>${cash(money.spent)} spent today. Set a monthly budget to get a safe amount for each day.</p>${button('Set budget', 'budget')}`}</section></div>
  <div class="twins full">${insightCards(ctx)}</div>`;
}
