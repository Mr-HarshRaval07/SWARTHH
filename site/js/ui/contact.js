import { $, ICON, button, esc } from './common.js';
import { openSheet } from './sheets.js';
import { HELP } from './reset.js';
import { isApple } from '../pwa.js';

/** The same number as in package.json. A test keeps them together. */
export const RELEASE = '1.4.0';
/** Where people can reach the maker. It is public, so nothing private belongs here. */
export const MAKER = { name: 'Harsh', linkedin: 'https://www.linkedin.com/in/harsh-raval07/' };
const out = 'target="_blank" rel="noopener noreferrer"';

/** Only the kind of device. The user sees it in the message and can take it out. */
export function deviceName(agent = navigator.userAgent, apart = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
  const kind = [[/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac/, 'Mac'], [/Linux|CrOS/, 'Linux or Chromebook']].find(([sign]) => sign.test(agent))?.[1] ?? 'Unknown device', tablet = kind === 'Mac' && isApple;
  return `${tablet ? 'iPad' : kind}, ${apart ? 'installed app' : 'browser'}`;
}
export const WORDS = {
  problem: { title: 'Report a problem', start: (device) => `Hi ${MAKER.name}, I found a problem in SWARTHH.\n\nWhat I did: \nWhat happened: \nWhat I expected: \n\nVersion ${RELEASE}, ${device}` },
  idea: { title: 'Suggest an idea', start: () => `Hi ${MAKER.name}, I have an idea for SWARTHH.\n\nMy idea: \nHow it would help me: ` },
};
export const contactCard = () => `<section class="card stack" id="contact"><h2>${ICON.people} Talk to ${MAKER.name}</h2><p>I'm the student who made SWARTHH. Say hello, tell me what broke, or share an idea. I'd be glad to hear from you.</p>
  <div class="row wrap start"><a class="btn accent" href="${MAKER.linkedin}" ${out}>Say hello</a>${button('Report a problem', 'contact', { data: { kind: 'problem' } })}${button('Suggest an idea', 'contact', { data: { kind: 'idea' } })}</div>
  <p class="muted small">These open my LinkedIn, and you need an account there to write to me. If you can't message me, send a connection request with a short note. SWARTHH sends nothing by itself. Replies can take a few days.</p>
  <details id="contact-help"><summary>Having a really hard time?</summary><div class="stack tight"><p>I'm not a counsellor, and I may not see your message in time.</p>${HELP}</div></details></section>`;
export function contactActions() {
  return {
    contact({ kind }) {
      const { title, start } = WORDS[kind];
      openSheet(title, `<label class="field"><span>Your message</span><textarea name="words" rows="9" maxlength="1500">${esc(start(deviceName()))}</textarea></label>
        <p class="muted small">Copy the message, then open LinkedIn to paste and send it. Please leave out private things, like health or money details.</p><p class="small">Only want the page? <a href="${MAKER.linkedin}" ${out}>Open LinkedIn</a></p><p class="good" role="status" data-next></p>`, async (data) => {
        try { await navigator.clipboard.writeText(data.get('words').trim()); } catch { return "Your browser doesn't allow copying here. Select the message and copy it yourself, then use the link above."; }
        // Some phones block a page that opens by itself after copying, so the next step is a real link.
        const go = Object.assign(document.createElement('a'), { className: 'btn wide accent', href: MAKER.linkedin, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open LinkedIn' });
        $('#sheet .btn.wide').replaceWith(go); $('#sheet [data-next]').textContent = 'Copied. Now open LinkedIn and paste it in a message.'; go.focus();
        return ' '; // Anything but nothing keeps the sheet open.
      }, { save: 'Copy the message' });
      const box = $('#sheet textarea'), at = box.value.indexOf(': ') + 2; box.focus(); box.setSelectionRange(at, at);
    },
  };
}
