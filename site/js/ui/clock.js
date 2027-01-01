import { completion, targetOn } from '../domain/quests.js';
import { dayKey } from '../domain/dates.js';
import { timeLeft } from '../domain/timer.js';
import { view } from '../domain/session.js';
import { $, ICON, button, countdown, esc, freeToast, keyOf, refocus } from './common.js';
import { bigClock } from './timer.js';

/** The countdown of a timed quest. It opens over the page as soon as a timer starts, so nobody has to look for it. */
const box = $('#clock'), R = 54, ROUND = 2 * Math.PI * R;
const LINE = { meditation: 'Sit, stand or lie down. When your thoughts wander, come back gently.', reading: 'Put your phone down next to you and read. SWARTHH keeps the time.' };
/** What the timer looks like now: time left, the share that has passed, and whether it waits for an answer. */
function now(state) {
  const quest = state.quests.find((q) => q.id === state.timer.questId), left = timeLeft(state, Date.now()), at = state.timer.startedAt === null ? state.timer.elapsed : Date.now() - state.timer.startedAt + state.timer.elapsed;
  return { quest, left, over: left <= 0, paused: state.timer.startedAt === null, share: Math.min(1, Math.max(0, at / Math.max(1, at + Math.max(0, left)))) };
}
function body(state) {
  const { quest: q, left, over, paused, share } = now(state), had = completion(state, q.id, dayKey(new Date()))?.minutes ?? 0;
  return `<header class="row"><h2 id="clock-title" tabindex="-1">${esc(q.name)}</h2>${over ? '' : button('Hide', 'timerHide', { key: 'clock-hide' })}</header><div class="guide">
    <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}"/><circle class="done" cx="60" cy="60" r="${R}" stroke-dasharray="${ROUND}" stroke-dashoffset="${ROUND * (1 - share)}" data-ring/></svg><p class="clock num" role="timer" aria-label="Time left" data-quest-clock>${countdown(left)}</p></div>
    <p class="step">${over ? "Time's up. Did you do it?" : paused ? 'Paused' : LINE[q.type] ?? ''}</p>${had && !over ? `<p class="small muted">${had} of ${targetOn(state, q, dayKey(new Date()))} minutes already counted today.</p>` : ''}</div>
    <div class="tools">${over ? button('Count it', 'timerStop', { cls: 'accent', key: 'clock-go' }) + button("Don't count", 'timerDrop', { key: 'clock-drop' })
    : button(paused ? 'Resume' : 'Pause', paused ? 'timerStart' : 'timerPause', { data: { id: q.id }, cls: 'accent', key: 'clock-go' }) + button('Finish', 'timerStop', { key: 'clock-stop' }) + button('Cancel', 'timerDrop', { key: 'clock-drop' })}</div>
    <p class="small hint-line">${over ? 'Only your answer counts it.' : 'Finish counts whole minutes. Cancel counts nothing. Hide keeps it running.'}</p>`;
}
let drawn = '';
export const openClock = (state) => { if (!state.timer || box.open) return; drawn = ''; paintClock(state, true); box.showModal(); $('#clock-title', box)?.focus(); };
export const closeClock = () => { if (box.open) { freeToast(box); box.close(); } };
/** Draws again only when the buttons or words change, so keyboard focus and the message line stay where they are. */
export function paintClock(state, opening = false) {
  if (!box.open && !opening) return;
  if (!state.timer) return closeClock();
  const { over, paused, quest } = now(state), look = `${quest.id}${over}${paused}${quest.target}`;
  if (look === drawn) return;
  const key = box.contains(document.activeElement) ? keyOf(document.activeElement) : null;
  drawn = look; $('.clock-body', box).innerHTML = body(state);
  if (key && !refocus(key, box)) $('#clock-title', box).focus();
}
/** Called every second. */
export function beatClock(state) {
  if (!state.timer) return;
  const { left, share } = now(state), ring = $('[data-ring]');
  document.querySelectorAll('[data-quest-clock]').forEach((at) => { const text = countdown(left); if (at.textContent !== text) at.textContent = text; });
  if (ring) ring.style.strokeDashoffset = ROUND * (1 - share);
}
/** A small bar on every screen while something is being timed. */
export function runningBar(state, screen) {
  const { session } = state; let out = '';
  if (state.timer) { const { quest, left, over, paused } = now(state); out += `<div class="running full" id="ticking">${ICON.clock}<span class="grow name">${esc(quest.name)}${over ? ": time's up" : paused ? ', paused' : ''}</span>${over ? '' : `<b class="num" data-quest-clock>${countdown(left)}</b>`}${button('Open', 'timerShow', { key: 'clock-open', attrs: `aria-label="Open the timer, ${esc(quest.name)}"` })}</div>`; }
  if (session && screen !== (session.kind === 'meditation' ? 'meditate' : 'timer')) { const at = Date.now(); out += `<a class="running full" id="running" href="#${session.kind === 'meditation' ? 'meditate' : 'timer'}">${ICON.clock}<span class="grow name">${esc(session.title)} ${view(session, at).done ? 'has ended' : session.startedAt === null ? 'is paused' : 'is running'}</span><b class="num" data-session-clock>${bigClock(session, at)}</b></a>`; }
  return out;
}
