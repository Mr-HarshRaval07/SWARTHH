import { RECOVERY_TEXT, recovery } from '../domain/healthEngine.js';
import { isPaused } from '../domain/quests.js';
import { PERSON } from '../storage/schema.js';
import { ICON, badge, button, dateText, esc, longDay, plural } from './common.js';

const FROM = { you: 'you chose', reminder: 'your reminder', history: 'when you usually do it' };
const BASIS = { rule: 'A fixed rule', model: 'Trained on your data', average: 'Simple average' };
/** The answer buttons are the same for every suggestion: do it, not today, this is wrong, change time. */
function controls(r) {
  const data = { id: r.id };
  return `<details class="why" id="why-${esc(r.id)}"><summary>Why, and other choices</summary><p class="small">${esc(r.why)}</p><p class="muted small">Based on: ${esc(r.from)} <span class="badge">${BASIS[r.basis] ?? BASIS.rule}</span></p>
    <div class="row wrap start">${button('Not today', 'mindLater', { data })}${button('This is wrong', 'mindWrong', { data })}${r.id === 'rest' || r.kind === 'money' || r.untimed ? '' : button('Change time', 'mindTime', { data })}</div></details>`;
}
const meta = (r) => `<span class="num meta">${ICON.clock}${r.minutes ? `${r.minutes} min${r.short ? ` of ${r.short}` : ''}` : 'No time needed'}${r.time ? ` · ${r.time} <span class="muted small">(${FROM[r.timeFrom]})</span>` : ''}</span>`;
const go = (r) => button(`${r.action.label} ${ICON.arrow}`, r.action.do, { data: { ...r.action.data, rec: r.id }, cls: 'accent', key: `go-${r.id}`, attrs: `aria-label="${r.action.label}: ${esc(r.title)}"` });

const setupLine = (state) => (state.person.asked ? '' : `<p class="small">MIND works better when it knows your focus and your time. ${button('Tell it', 'person', { cls: 'small' })}</p>`);
/** The one next step, at the top of Today. */
export function mindCard({ state, mind }) {
  const [first] = mind.items, setup = setupLine(state);
  if (!first) return `<section class="card stack full" id="mind"><div class="row"><h2>${ICON.mind} SWARTHH MIND</h2><a href="#mind" class="link">Weekly review</a></div><p>${mind.left === 0 && mind.waiting ? "You've used the time you set aside for today. Resting is a good plan." : state.quests.length ? 'Nothing needs you right now. Enjoy it.' : 'Add a quest or a goal, and MIND will suggest what to do first.'}</p>${setup}</section>`;
  return `<section class="next full" id="mind" style="--art:url(art/books.svg)"><div class="stack tight"><p class="eyebrow">${ICON.star} Your next best step</p><h2 class="big-title">${esc(first.title)}</h2><p class="lead">${esc(first.why)}</p>${meta(first)}${controls(first)}</div><div class="cta">${go(first)}</div></section>`;
}
/** The other suggestions, further down, so the quests come first. */
export function mindMore({ state, mind, nowMinutes, today }) {
  const [first, ...rest] = mind.items;
  if (!first) return '';
  const note = state.mind.notes[Object.keys(state.mind.notes).filter((d) => d < today).sort().at(-1)], setup = setupLine(state);
  return `<section class="card stack full" id="mind-more"><div class="row wrap"><h2>${ICON.mind} SWARTHH MIND</h2><a href="#mind" class="link">Weekly review</a></div>
    ${note?.next ? `<p class="small">You wrote for today: <strong>${esc(note.next)}</strong></p>` : ''}
    ${rest.length ? `<ul class="plain recs">${rest.map((r) => `<li class="rec"><div class="row"><div class="grow"><strong>${esc(r.title)}</strong><br><span class="muted small">${esc(r.why)}</span><br>${meta(r)}</div>${go(r)}</div>${controls(r)}</li>`).join('')}</ul>` : '<p class="muted">One thing is enough for now.</p>'}
    <p class="muted small">At most three suggestions, fitted into your ${PERSON.minutes[state.person.minutes]} a day${mind.left ? '' : ', which is now full'}. ${button('Change', 'person', { cls: 'link small' })}</p>${setup}${nowMinutes >= 1080 && !state.mind.notes[today] ? `<div class="row wrap start">${button('Look back on today', 'reflect')}<span class="muted small">Optional, about a minute.</span></div>` : ''}</section>`;
}

export function insightCards({ state, forecast: f, outlooks, cash, today }) {
  const due = [...outlooks].filter(([, o]) => o.chance !== null), chance = due.length ? due.reduce((t, [, o]) => t + o.chance, 0) / due.length : null, model = due.some(([, o]) => o.status === 'model');
  const week = Array.from({ length: 7 }, (_, i) => i).map((i) => { const d = new Date(`${today}T12:00`); d.setDate(d.getDate() - 6 + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const done = week.map((d) => state.quests.filter((q) => state.completions[q.id]?.[d]?.done).length), most = Math.max(1, ...done);
  return `<section class="card stack half"><div class="row"><h2>${ICON.chart} Budget forecast</h2><a class="link" href="#money">Details</a></div>${f.status === 'insufficient' ? `<p class="muted">Starts after ${plural(f.need, 'day')} of expenses. You have ${f.have}.</p>` : `<p class="total num">${cash(f.value)}</p>${f.over === null ? '<p class="muted small">Set a budget to compare it.</p>' : `<p class="${f.over > 0 ? 'over' : 'good'}">${f.over > 0 ? `≈ ${cash(f.over)} over budget` : `≈ ${cash(-f.over)} under budget`}</p>`}<p>${badge(f.status)}</p>`}</section>
  <section class="card stack half"><h2>${ICON.tick} Habit insight</h2>${chance === null ? `<p class="muted">${isPaused(state, today) ? 'Your quests are resting, so there is nothing to estimate.' : 'Shows your chances for open habits after three recorded days.'}</p>` : `<div class="row"><div><p class="total num">${Math.round(chance * 100)}%</p><p class="muted small">Average chance for the ${plural(due.length, 'habit')} still open today</p></div></div>`}
    <div class="bars" role="img" aria-label="Quests done in the last 7 days: ${done.join(', ')}">${done.map((n) => `<i style="height:${Math.max(6, (n / most) * 100)}%"></i>`).join('')}</div>${chance === null ? '' : `<p>${badge(model ? 'model' : 'average')}</p>`}</section>`;
}

export function mindScreen({ state, review: v, cash, today }) {
  const pct = (x) => `${Math.round(x * 100)}%`, rest = recovery(state, today), notes = Object.entries(state.mind.notes).sort().reverse();
  const spendChange = v.spentBefore ? (v.spent - v.spentBefore) / v.spentBefore : null;
  return `<h1 class="full">SWARTHH MIND</h1>
  <section class="card stack"><h2>Your last 7 days</h2>${v.due ? `<p><span class="total num">${v.kept} of ${v.due}</span><br>quests kept (${pct(v.share)})${v.change === null ? '' : Math.abs(v.change) < 0.03 ? ', about the same as the week before' : `, ${pct(Math.abs(v.change))} ${v.change > 0 ? 'more' : 'less'} than the week before`}.</p><div class="meter"><i style="width:${v.share * 100}%"></i></div>` : '<p class="muted">No quests were planned last week.</p>'}
    <dl><dt>Focused minutes</dt><dd class="num">${v.minutes}</dd><dt>Workouts</dt><dd class="num">${v.workouts}</dd><dt>Everyday spending</dt><dd class="num">${cash(v.spent)}</dd></dl>
    ${spendChange === null ? '' : `<p class="muted small">The week before: ${cash(v.spentBefore)}.${v.top ? ` Most of last week's money went to ${v.top[0]}.` : ''}</p>`}</section>
  <section class="card stack"><h2>What stands out</h2><ul>${[v.best && `<strong>${esc(v.best.quest.name)}</strong> went best: ${v.best.kept} of ${v.best.due}.`, v.weakest && `<strong>${esc(v.weakest.quest.name)}</strong> was hardest: ${v.weakest.kept} of ${v.weakest.due}. A smaller target or another time may help.`,
    v.pattern && `Over four weeks, ${longDay(v.pattern.low.name)}s were hardest (${pct(v.pattern.low.share)}) and ${longDay(v.pattern.high.name)}s easiest (${pct(v.pattern.high.share)}).`, rest.status === 'rest' && RECOVERY_TEXT[rest.reason](rest)].filter(Boolean).map((x) => `<li>${x}</li>`).join('') || '<li>Not enough recorded yet to say anything honest.</li>'}</ul>
    <p class="muted small">These are plain counts from your own records.</p><div>${button('Change focus and time', 'person')}</div></section>
  <section class="card stack full"><div class="row wrap"><h2>Evening notes</h2>${button(state.mind.notes[today] ? "Edit today's note" : 'Look back on today', 'reflect')}</div>${notes.length ? `<ul class="plain">${notes.slice(0, 14).map(([d, n]) => `<li><p class="muted small">${dateText(d, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${n.good ? `<p>Went well: ${esc(n.good)}</p>` : ''}${n.hard ? `<p>Got in the way: ${esc(n.hard)}</p>` : ''}${n.next ? `<p>Next: ${esc(n.next)}</p>` : ''}<div>${button('Delete', 'dropReflection', { data: { day: d }, cls: 'link small', attrs: `aria-label="Delete the note from ${dateText(d, { day: 'numeric', month: 'long' })}"` })}</div></li>`).join('')}</ul>` : '<p class="muted">Optional. Notes stay on this device.</p>'}</section>
  <section class="card stack full"><h2>How MIND decides</h2><p>Health rules come first, then your own answers, then scores. Two small models learn only from your habits and spending on this device. Weight, age, injuries and moods are never used for learning.</p><p><a href="#models">Developer: model evaluation</a></p></section>`;
}
