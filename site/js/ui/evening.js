import { soundsUrgent } from '../reset/content.js';
import { MOST_TODOS, TODO_MAX, linesOf } from '../domain/todos.js';
import { HELP, openStage } from './reset.js';
import { $, ICON, button, plural } from './common.js';

/** What was typed but not saved yet, kept in memory only, so closing the page by mistake loses nothing. */
let draft = '';

export const eveningCard = (waiting) => `<section class="card stack" id="evening"><h2>${ICON.moon} Clear my mind</h2><p>${waiting ? `${plural(waiting, 'thing')} written down for after you sleep. You don't have to hold on to ${waiting === 1 ? 'it' : 'them'} tonight.` : 'Write down what is waiting for tomorrow, so your head can rest.'}</p><div>${button(waiting ? 'Add more' : 'Write it down', 'clearMind', { cls: waiting ? '' : 'accent' })}</div></section>`;

/** Two pages: write what is waiting, then something calm. `save(lines)` puts them on the to-do list and says whether that worked. */
export function clearMind({ when, room, save, open, rain, leave }) {
  const stage = $('#stage'), tap = (name, attrs, cls = '') => `<button type="button" class="btn ${cls}" ${attrs}>${name}</button>`, on = (selector, run) => { const b = $(selector, stage); if (b) b.onclick = run; };
  let written = false, urgent = false;
  /** Each page starts at its title, so a keyboard or screen reader begins there. Help, once needed, stays on every page that follows. */
  const page = (name, body, cls) => { const help = urgent && cls === 'guide-stage' ? `<section class="card alert stack" id="urgent">${HELP}</section>` : ''; openStage(name, body.replace('<div class="tools">', (tools) => help + tools), cls, null); $('[data-close]', stage).textContent = 'Close'; const title = $('h2', stage); title.tabIndex = -1; title.focus(); };
  function ask() {
    page('Clear my mind', `<div class="write stack"><p>What is waiting for you ${when}? Write one thing on each line. A few minutes are enough.</p>
      <label class="field"><span>Waiting for me</span><textarea rows="8" autocomplete="off" aria-describedby="mind-tip mind-error" placeholder="Email the lab file to sir&#10;Pack the ID card"></textarea></label>
      <p class="small muted" id="mind-tip">Being exact helps. “Revise unit 3, pages 40 to 52” is easier to let go of than “study”.</p><p class="error" id="mind-error" role="alert"></p>
      <section class="card alert stack" id="urgent" hidden>${HELP}<p class="small">Some words here suggested you may be in danger. This was noticed on this device only, and nobody was told.</p></section>
      <div class="row wrap start">${tap('Put it on my list', 'data-save', 'accent')}${tap('Skip writing', 'data-skip')}</div><p class="small muted">Each line becomes a to-do for that day. You can change or delete it there.</p></div>`, 'writing');
    const box = $('textarea', stage), error = $('#mind-error', stage);
    const check = () => { draft = box.value; error.textContent = ''; $('#urgent', stage).hidden = !soundsUrgent(box.value); };
    box.value = draft; box.oninput = check; check(); box.focus();
    on('[data-skip]', () => { urgent = soundsUrgent(box.value); calm(0); });
    on('[data-save]', async () => {
      const all = linesOf(box.value), lines = all.filter((x) => !soundsUrgent(x)), long = lines.find((x) => x.length > TODO_MAX);
      if (!all.length) { error.textContent = 'Write at least one thing, or tap Skip writing.'; return box.focus(); }
      if (long) { error.textContent = `Please make this line shorter, or split it in two: “${long.slice(0, 30)}…”`; return box.focus(); }
      if (lines.length > room()) { error.textContent = `Your to-do list is nearly full (${MOST_TODOS}). Clear the finished ones first.`; return; }
      const button = $('[data-save]', stage), heavy = soundsUrgent(box.value); button.disabled = true;
      const say = lines.length ? await save(lines) : () => {};
      if (!box.isConnected) return say?.();
      if (!say) { button.disabled = false; error.textContent = "This couldn't be saved. Your words are still here, so please copy them somewhere safe before you close this page."; return box.focus(); }
      // Words about dying are not a task. They are not put on a list, and the next page answers them.
      draft = ''; written ||= lines.length > 0; urgent = heavy; calm(lines.length); if (!heavy) say();
    });
  }
  function calm(n) {
    const heavy = `<p class="step">What you wrote sounds very hard. You don't have to get through this alone.</p><p>Please talk to a person now. What you wrote about this isn't saved.${n ? ' The other lines are on your list.' : ''}</p>`;
    page(urgent ? 'You matter' : 'Good night', urgent ? `<div class="guide">${heavy}</div><div class="tools">${tap('Breathe slowly', 'data-breathe')}${tap('Listen to rain', 'data-rain')}</div>` : `<div class="guide"><p class="step">${n ? `${n === 1 ? 'It is' : `All ${n} are`} written down. You don't have to carry ${n === 1 ? 'it' : 'them'} tonight.` : 'Everything can wait until you have slept.'}</p><p>If you like, let your breath or the rain do the rest.</p></div><div class="tools">${tap('Breathe slowly', 'data-breathe', 'accent')}${tap('Listen to rain', 'data-rain')}${tap("I'm ready to sleep", 'data-sleep')}</div>`, 'guide-stage');
    on('[data-breathe]', () => { stage.close(); open('breathing', () => calm(0)); });
    on('[data-rain]', () => { rain(); page('Rain', `<div class="guide"><div class="breath still" aria-hidden="true"></div><p class="step">You can close your eyes now.</p><p class="small">The rain stops when you close this page. Your phone may stop it when the screen turns off.</p></div><div class="tools">${tap("I'm ready to sleep", 'data-sleep', 'accent')}</div>`, 'guide-stage'); on('[data-sleep]', sleep); });
    on('[data-sleep]', sleep);
  }
  function sleep() { stage.close(); leave(urgent ? 'Please stay near someone you trust.' : written ? 'Sleep well. Tomorrow is written down.' : 'Sleep well.'); }
  ask();
}
