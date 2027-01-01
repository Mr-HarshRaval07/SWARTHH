import { coach, goalView } from '../domain/goals.js';
import { PERSON } from '../storage/schema.js';
import { sessionsLine } from './timer.js';
import { goodToKnow } from './learn.js';
import { ICON, button, dateText, esc, plural } from './common.js';

const PACE = { behind: 'A little behind your date', past: 'Past your date', on: 'On pace', open: 'No date set' };
export function goalsScreen({ state, today }) {
  const open = state.goals.filter((g) => !g.closed), closed = state.goals.filter((g) => g.closed);
  const card = (g) => { const v = goalView(g, today); return `<section class="card stack" id="goal-${esc(g.id)}"><div class="row"><div class="grow"><h2>${esc(g.name)}</h2><p class="muted small">${PERSON.focus[g.focus]} · ${g.minutes} min at a time${g.due ? ` · by ${dateText(g.due, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</p></div><button class="link" data-do="goal" data-id="${esc(g.id)}" aria-label="Edit ${esc(g.name)}">Edit</button></div>
    <div class="meter"><i style="width:${v.share * 100}%"></i></div><p class="small num">${v.done} of ${plural(v.total, 'stage')} · ${PACE[v.pace]}${sessionsLine(state, g.id) ? ` · ${sessionsLine(state, g.id)}` : ''}</p>
    <ol class="stages">${g.stages.map((s) => `<li><button class="item" data-do="stage" data-id="${esc(g.id)}" data-stage="${esc(s.id)}" data-k="st${esc(s.id)}" aria-pressed="${!!s.done}"><span class="tick">${ICON.tick}</span><span class="grow name">${esc(s.name)}</span></button></li>`).join('')}</ol>
    <p class="tip">${esc(coach(g, today, state.person.style))}</p>${v.phase === 'finished' ? `<div>${button('Close this goal', 'closeGoal', { data: { id: g.id }, cls: 'accent' })}</div>` : `<div>${button('Start a session', 'sessionStart', { data: { kind: g.focus === 'body' ? 'other' : 'study', goal: g.id } })}</div>`}</section>`; };
  return `<header class="full row"><h1>Goals</h1>${button('New goal', 'goal', { cls: 'accent' })}</header>
    ${open.length ? open.map(card).join('') : `<section class="card stack full"><h2>What would you like to build?</h2><p>Choose one goal and SWARTHH splits it into small stages. MIND then suggests only the next one.</p><div>${button('Create a goal', 'goal', { cls: 'accent' })}</div></section>`}
    ${goodToKnow('goals')}${closed.length ? `<details class="card full" id="closed-goals"><summary>Finished (${closed.length})</summary><ul class="plain">${closed.map((g) => `<li class="row"><span>${esc(g.name)}</span><span class="muted small">${dateText(g.closed, { day: 'numeric', month: 'short', year: 'numeric' })}</span></li>`).join('')}</ul></details>` : ''}`;
}
