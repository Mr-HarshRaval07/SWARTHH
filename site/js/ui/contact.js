import { ICON, button, esc } from './common.js';
import { HELP } from './reset.js';
import { isApple } from '../pwa.js';

/** The same number as in package.json. A test keeps them together. */
export const RELEASE = '1.4.1';
/** Where people can reach the maker. Everyone can see it. Without an address, nothing about contact is shown. */
export const MAKER = { name: 'Harsh', email: 'ravalharshs7426@gmail.com' };

/** Only the kind of device. The user sees it in the message and can take it out. */
export function deviceName(agent = navigator.userAgent, apart = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
  const kind = [[/iPhone|iPod/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac/, 'Mac'], [/Linux|CrOS/, 'Linux or Chromebook']].find(([sign]) => sign.test(agent))?.[1] ?? 'Unknown device', tablet = kind === 'Mac' && isApple;
  return `${tablet ? 'iPad' : kind}, ${apart ? 'installed app' : 'browser'}`;
}
/** Opens the user's own email app with a message they can change. They send it, or not. */
const mail = (subject, lines) => esc(`mailto:${MAKER.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n'))}`);
export function contactCard() {
  if (!MAKER.email) return '';
  const hi = `Hi ${MAKER.name},`;
  return `<section class="card stack" id="contact"><h2>${ICON.people} Talk to ${MAKER.name}</h2><p>I'm the student who made SWARTHH. Say hello, tell me what broke, or share an idea. I'd be glad to hear from you.</p>
  <div class="row wrap start"><a class="btn accent" href="${mail('Hello from SWARTHH', [hi, '', ''])}">Say hello</a><a class="btn" href="${mail('A problem in SWARTHH', [hi, '', 'What I did: ', 'What happened: ', 'What I expected: ', '', `Version ${RELEASE}, ${deviceName()}`])}">Report a problem</a><a class="btn" href="${mail('An idea for SWARTHH', [hi, '', 'My idea: ', 'How it would help me: '])}">Suggest an idea</a></div>
  <div class="row wrap start"><span class="address">${esc(MAKER.email)}</span>${button('Copy the address', 'contactCopy', { cls: 'link small' })}</div>
  <p class="muted small">The buttons open your own email app, and nothing is sent until you send it. I will see your email address. Please leave out private things, like health or money details. Replies can take a few days.</p>
  <details id="contact-help"><summary>Having a really hard time?</summary><div class="stack tight"><p>I'm not a counsellor, and I may not see your message in time.</p>${HELP}</div></details></section>`;
}
export const contactLink = () => (MAKER.email ? `<p class="full">Didn't find your answer? <a href="#profile/contact">Talk to ${MAKER.name}</a> in Profile.</p>` : '');
export const contactActions = ({ say }) => ({
  async contactCopy() { try { await navigator.clipboard.writeText(MAKER.email); say('Address copied.'); } catch { say("Your browser doesn't allow copying here. Select the address and copy it yourself."); } },
});
