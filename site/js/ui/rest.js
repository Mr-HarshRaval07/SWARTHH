import { addDays, isDay } from '../domain/dates.js';
import { setCompletion } from '../domain/quests.js';
import { BACK, breakOn, dropBreak, endBreak, isEasy, nextBreak, pastBreaks, putBreak, setEasy } from '../domain/rest.js';
import { newId } from '../storage/schema.js';
import { $, ICON, button, dateText } from './common.js';
import { openSheet } from './sheets.js';

const long = (day) => dateText(day, { weekday: 'long', day: 'numeric', month: 'long' });
/** What a break protects, for people who see streaks and people who don't. */
const safe = (state, verb) => (state.settings.hideStreaks ? 'nothing you have done is lost' : `your streaks ${verb} safe`);
/** The card while quests rest. Today puts the day's quests into `anyway`, for anyone who feels like it. */
export function breakCard(state, today, anyway = '') {
  const now = breakOn(state, today);
  return `<section class="card stack full" id="break"><h2>${ICON.reset} You're on a break</h2><p>${now.to === null ? 'It lasts until you end it.' : `The last day is ${now.to === today ? 'today' : long(now.to)}.`} Your quests are resting and ${safe(state, 'are')}. Take the time you need.</p>
    <div class="row wrap start">${button('End the break', 'breakEnd', { cls: 'accent' })}${button('Change the dates', 'breakEdit', { data: { id: now.id } })}</div>${anyway}</section>`;
}
/** On Quests: take a break, or see the one that is planned. */
export function breakPlan(state, today) {
  const old = pastBreaks(state, today).slice(0, 10), short = (day) => dateText(day, { day: 'numeric', month: 'short' });
  const before = old.length ? `<details id="old-breaks"><summary>Earlier breaks</summary><ul class="plain">${old.map((p) => `<li class="row"><span>${short(p.from)}${p.to === p.from ? '' : ` to ${short(p.to)}`}</span>${button('Change', 'breakEdit', { data: { id: p.id }, cls: 'link small', attrs: `aria-label="Change the break from ${short(p.from)}"` })}</li>`).join('')}</ul></details>` : '';
  if (breakOn(state, today)) return breakCard(state, today, before);
  const next = nextBreak(state, today);
  return `<section class="card stack full" id="break"><h2>${ICON.reset} Days off</h2>${next ? `<p>A break is planned from ${long(next.from)}${next.to ? ` to ${long(next.to)}` : ''}.</p><div>${button('Change the dates', 'breakEdit', { data: { id: next.id } })}</div>${before}`
    : `<p>Ill, travelling or in exams? During a break your quests rest and ${safe(state, 'stay')}.</p><div>${button('Take a break', 'breakEdit')}</div>${before}`}</section>`;
}
/** Under today's quests: a smaller day, or days off. */
export function gentleRow(state, today, open) {
  if (isEasy(state, today)) return `<div class="tip row wrap" id="easy-day"><p class="grow"><strong>Easy day.</strong> Your goals are smaller today, and they still count.</p>${button('Back to normal', 'easyDay')}${button('Take a break', 'breakEdit')}</div>`;
  return `<div class="row wrap start" id="gentle">${open ? button("I'm low today", 'easyDay') : ''}${button('Take a break', 'breakEdit')}</div>`;
}
export function restActions({ store, say, undoable, today }) {
  return {
    easyDay() {
      const day = today(), on = !isEasy(store.state, day);
      // The timer's length follows the goal, so changing it halfway could lose minutes.
      if (store.state.timer) return say('Finish or cancel the running timer first. Then you can change the day.');
      undoable((s) => setEasy(s, day, on), on ? 'Smaller goals for today' : 'Back to your normal goals');
    },
    /** For a planned workout on an easy day. It keeps the streak, and only a real workout earns XP. */
    easyMove({ id }) { const day = today(); undoable((s) => setCompletion(s, id, day, { done: true }), 'Counted. Any movement is good today'); },
    breakEnd() { const day = today(); undoable((s) => endBreak(s, day), 'Welcome back. Your quests are open again'); },
    breakEdit({ id }) {
      const day = today(), old = store.state.pauses.find((p) => p.id === id), earliest = addDays(day, -BACK);
      const form = openSheet(old ? 'Change the break' : 'Take a break', `<p>Your quests rest on these days and ${safe(store.state, 'stay')}. You can still do a quest if you feel like it. SWARTHH doesn't ask why.</p>
        <label class="field"><span>First day</span><input type="date" name="from" value="${old?.from ?? day}"></label><p class="muted small">It can start up to ${BACK} days ago, in case you were ill and couldn't open SWARTHH.</p>
        <label class="field"><span>Last day</span><input type="date" name="to" value="${old?.to ?? ''}"></label><p class="muted small">Leave it empty if you don't know yet. Alarms you added to your calendar will keep ringing.</p>`, (data) => {
        const from = data.get('from'), to = data.get('to') || null;
        if (!isDay(from) || (from < earliest && from !== old?.from)) return `Choose a first day from ${dateText(earliest, { day: 'numeric', month: 'long' })} on.`;
        if (to !== null && (!isDay(to) || to < from)) return 'The last day can\'t be before the first day.';
        undoable((s) => putBreak(s, { id: old?.id ?? newId(), from, to }), from > day ? `Break planned from ${long(from)}` : to !== null && to < day ? 'Those days now count as a break' : 'Enjoy your break');
      }, { save: old ? 'Save' : 'Start the break', remove: old ? 'Delete this break' : '' });
      if (old) form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { $('#sheet').close(); undoable((s) => dropBreak(s, old.id), 'Break deleted'); } });
    },
  };
}
