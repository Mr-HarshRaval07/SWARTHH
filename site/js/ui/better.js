import { find } from '../reset/content.js';
import { HELP, openStage } from './reset.js';
import { $, esc } from './common.js';

/** What to offer for each feeling, best first. Only one is shown at a time. Ids are games and exercises from RESET. */
export const FEELINGS = {
  stressed: ['Stressed', 'That sounds like a lot at once. Let\'s slow one minute down.', ['breathing', 'wrap', 'walk']],
  sad: ['Sad', "It's okay to feel sad. You don't have to fix it.", ['memory', 'chimes', 'talk']],
  overthinking: ['Overthinking', 'A thought can be put down for a while, even when it isn\'t solved.', ['letgo', 'grounding', 'list']],
  tired: ['Tired', 'Being tired is a reason to rest, not a failure.', ['rest', 'easy', 'jaw', 'quiet']],
  lonely: ['Lonely', 'Many people feel this way, and one small message can change an evening.', ['hello', 'tree', 'memory']],
  lift: ['I just want a lift', 'Good idea. Something small and nice, then.', ['bubbles', 'zen', 'music']],
};
const SPECIAL = {
  rest: { name: 'Rest, with the sound of rain', line: 'Lie down or lean back for a few minutes. Nothing on your list will run away. The rain stops when you leave this page or tap Stop.', go: 'Play the rain' },
  easy: { name: 'Make today smaller', line: 'Your quests ask for less today, and they still count. You can switch back at any time.', go: 'Make it smaller' },
  hello: { name: 'Say hello to someone you trust', line: 'It can be as short as: “Hey, I thought of you. Do you have ten minutes this week?” SWARTHH can\'t send it, so open the app you usually use.', done: 'I did, or I will' },
};
/** What is left to offer: games need playing time, a good moment has to exist, and a day can be made smaller once. */
export const offersFor = (feeling, { playing, memory, easy = false }) => FEELINGS[feeling][2].filter((id) => (id === 'memory' ? !!memory : id === 'easy' ? easy : SPECIAL[id] || find(id).kind !== 'game' || playing));

/**
 * One question, one small thing, and a look back. What someone feels lives only in these few variables and is never stored.
 * `open(id, then)` starts a game or an exercise from RESET and calls then() when it closes.
 */
export function better({ memory, playing, open, rain, leave, canEase, ease }) {
  const nudge = `<details class="small"><summary>Need help from a person now?</summary><div class="stack">${HELP}</div></details>`;
  const page = (name, body, tools = '') => { openStage(name, `<div class="guide">${body}</div>${tools ? `<div class="tools">${tools}</div>` : ''}${nudge}`, 'guide-stage', null); $('[data-close]', stage).textContent = 'Close'; };
  const stage = $('#stage'), on = (selector, run) => { stage.querySelectorAll(selector).forEach((b) => { b.onclick = () => run(b); }); }, tap = (name, attrs, cls = '') => `<button type="button" class="btn ${cls}" ${attrs}>${name}</button>`;
  function ask() {
    page('Make my day better', `<p class="step">How do you feel right now?</p><div class="chips" role="group" aria-label="How you feel">${Object.entries(FEELINGS).map(([id, [name]]) => tap(name, `data-feel="${id}"`)).join('')}</div><p class="small muted">Your answer isn't saved anywhere.</p>`);
    on('[data-feel]', (b) => offer(b.dataset.feel, 0));
  }
  function offer(feeling, n) {
    const list = offersFor(feeling, { playing: playing(), memory, easy: canEase }), id = list[n];
    if (!id) return enough();
    const x = SPECIAL[id] ?? (id === 'memory' ? { name: 'A good moment you wrote down', line: `“${memory.text}”`, done: 'That was nice' } : find(id)), starts = x.kind === 'game' || x.kind === 'exercise';
    page('One small thing', `${n ? '' : `<p>${FEELINGS[feeling][1]}</p>`}<p class="step">${esc(x.name)}</p><p>${esc(x.line)}</p>`, `${tap(starts ? 'Start' : x.go ?? x.done ?? "I'll do that", 'data-go', 'accent')}${list[n + 1] ? tap('Something else', 'data-next') : ''}`);
    on('[data-go]', () => { if (starts) { stage.close(); open(id, () => after(feeling, n)); } else if (id === 'easy') { stage.close(); ease(); } else if (id === 'rest') { rain(true); page('Rest', '<div class="breath still" aria-hidden="true"></div><p class="step">You can close your eyes now.</p>', tap('I have rested', 'data-up', 'accent')); on('[data-up]', () => { rain(false); after(feeling, n); }); } else after(feeling, n); });
    on('[data-next]', () => offer(feeling, n + 1));
  }
  function after(feeling, n) {
    page('And now?', '<p class="step">Do you feel a little better?</p>', tap('Yes, a little', 'data-yes', 'accent') + tap('Not really', 'data-no') + tap('I feel worse', 'data-worse'));
    on('[data-yes]', () => { stage.close(); leave('Good. Take that with you into the rest of the day.'); });
    on('[data-no]', () => offer(feeling, n + 1)); on('[data-worse]', () => enough(true));
  }
  function enough(worse = false) {
    page(worse ? 'Thank you for being honest' : 'Some days are like this', `<p class="step">${worse ? "You don't have to go through this alone." : "It didn't lift yet, and that's allowed."}</p><p>${worse ? 'Please consider telling someone you trust how bad it is.' : 'Talking to someone you trust often helps more than any app. If low days keep coming back for two weeks or more, a doctor or counsellor is a good person to ask.'}</p>${worse ? `<div class="card alert stack">${HELP}</div>` : ''}`);
  }
  ask();
}
