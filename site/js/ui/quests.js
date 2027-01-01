import { WEEKDAYS, weekday } from '../domain/dates.js';
import { createdDay, daysOn, isDone, isDue, isPaused, isTimed, lastDays } from '../domain/quests.js';
import { goodToKnow } from './learn.js';
import { breakPlan } from './rest.js';
import { ICON, TINT, button, dayText, esc } from './common.js';

export function daysText(days) {
  const key = [...days].sort().join('');
  return { 1234567: 'Every day', 12345: 'Weekdays', 67: 'Weekends' }[key] ?? [...days].sort().map((d) => WEEKDAYS[d - 1]).join(', ');
}
/** What can remind the user, said honestly: inside the app while it is open, and the phone's own calendar for the rest. */
function reminders(active, settings) {
  const set = active.filter((q) => q.reminder).sort((a, b) => (a.reminder < b.reminder ? -1 : 1));
  return `<section class="card stack full" id="reminders"><h2>${ICON.bell} Reminders</h2>
    ${set.length ? `<ul class="plain">${set.map((q) => `<li class="row"><span class="grow">${esc(q.name)}</span><span class="num muted">${q.reminder}</span></li>`).join('')}</ul>` : '<p class="muted">No quest has a time yet. Tap Edit on a quest to give it one.</p>'}
    <div class="stack tight"><h3>While SWARTHH is open</h3><p>A message appears when a quest is due.</p><label class="check"><input type="checkbox" name="chime" data-setting="chime" ${settings.chime ? 'checked' : ''}><span>Play a soft chime too</span></label><label class="check"><input type="checkbox" name="notify" data-setting="notify" ${settings.notify ? 'checked' : ''}><span>Notify me while I'm in another window or app<br><span class="muted small">Your browser asks for permission. The notification never says what is due.</span></span></label></div>
    <div class="stack tight"><h3>When SWARTHH is closed</h3><p>A website can't reach you then, but your calendar can. It works on iPhone, Android and computers.</p><div class="row wrap start">${set.length ? button('Add my quests to my calendar', 'ics', { cls: 'accent' }) : ''}${button('One reminder a day', 'dailyReminder')}</div><p class="muted small">If you change a time later, delete the old calendar event and add it again.</p></div></section>`;
}
/** A streak is good news or a fresh start, and never a zero. */
function streakLine({ current, best }) {
  if (current) return `${current >= 3 ? ICON.flame : ''}<strong data-n="${current}">${current}</strong> in a row · best ${best}`;
  return best ? `Ready to start again. Your best is ${best}.` : 'Ready when you are.';
}
export function questsScreen({ state, today, streaks }) {
  const active = state.quests.filter((q) => !q.archived), archived = state.quests.filter((q) => q.archived), week = lastDays(today, 7);
  const saved = Object.values(streaks.shields).at(-1), hide = state.settings.hideStreaks;
  const card = (q) => { const s = streaks.quests[q.id], detail = [daysText(daysOn(q, today)), isTimed(q) && `${q.target} min`, q.type === 'count' && `${q.target} ${esc(q.unit)}`, q.reminder].filter(Boolean).join(' · ');
    return `<li class="habit" style="--c:var(--${TINT[q.type]})"><div class="row"><div class="grow"><h2>${esc(q.name)}</h2><p class="muted small num">${detail}</p>${hide ? '' : `<p class="small num">${streakLine(s)}</p>`}</div>
      <button class="link" data-do="quest" data-id="${esc(q.id)}" data-k="e${esc(q.id)}" aria-label="Edit ${esc(q.name)}">Edit</button></div>
      <div class="week">${week.map((d) => { const shielded = !hide && streaks.shields && Object.values(streaks.shields).some((x) => x.questId === q.id && x.day === d) && !isDone(state, q.id, d);
        const off = isPaused(state, d) && isDue(q, d) && !isDone(state, q.id, d); const locked = !isDue(q, d) || d < createdDay(q) || (d === today && q.type !== 'habit');
        return `<button data-do="tick" data-id="${esc(q.id)}" data-day="${d}" data-k="w${esc(q.id)}${d}" aria-pressed="${isDone(state, q.id, d)}" aria-label="${esc(q.name)}, ${dayText(d, today)}${shielded ? ', saved by shield' : off ? ', on a break' : ''}" class="${d === today ? 'now' : ''} ${isDue(q, d) ? '' : 'rest'}" ${locked ? 'disabled' : ''}><span>${WEEKDAYS[weekday(d) - 1]}</span><span class="tick ${shielded ? 'shield' : off ? 'off' : ''}">${shielded ? 'S' : off ? '–' : ICON.tick}</span></button>`; }).join('')}</div></li>`; };
  return `<header class="full row"><h1>Quests</h1>${button('New quest', 'quest', { cls: 'accent' })}</header>
    <p class="muted small full">Quests repeat. For something you only need to do once, use <a href="#today">To do today</a>.</p>
    <section class="card row wrap full" id="to-challenges"><div class="grow"><h2>${ICON.people} Challenges</h2><p class="muted">A few days of reading, moving, talking, tidying or anything else. Invite a friend if you like.</p></div><a class="btn" href="#challenges">See challenges</a></section>
    ${active.length ? breakPlan(state, today) : ''}
    ${hide ? '' : `<section class="card full"><h2>${streaks.shieldReady ? 'Your streak shield is ready' : 'Shield used this week'}</h2><p class="muted">${streaks.shieldReady ? 'It saves the first missed quest of the week by itself.' : `It saved ${esc(state.quests.find((q) => q.id === saved.questId)?.name ?? 'a quest')} ${/^(Today|Yesterday)$/.test(dayText(saved.day, today)) ? dayText(saved.day, today).toLowerCase() : `on ${dayText(saved.day, today)}`}.`} A new one arrives on Monday.</p></section>`}
    ${active.length ? `<ul class="cards full">${active.map(card).join('')}</ul><p class="muted small full">Forgot to tick something? Tap the day. ${hide ? 'Past days earn no XP.' : 'It fixes your streak but earns no XP. Rest days and breaks never end a streak.'}</p>
      ${reminders(active, state.settings)}`
    : `<section class="card stack full"><p>Small quests you keep beat big ones you drop.</p><div>${button('Add starter quests', 'starter', { cls: 'accent' })}</div></section>`}
    ${goodToKnow('quests')}
    ${archived.length ? `<details id="archived" class="card full"><summary>Archived (${archived.length})</summary><ul class="plain">${archived.map((q) => `<li class="row"><span>${esc(q.name)}</span>${button('Restore', 'restoreQuest', { data: { id: q.id } })}</li>`).join('')}</ul></details>` : ''}`;
}
