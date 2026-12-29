import { ICON, button } from './common.js';
import { wordmark } from './logo.js';

export const TAGLINE = 'Be selfish enough to build yourself.';
export const welcomeScreen = () => `<section class="welcome full" style="--art:url(art/window.svg)"><div class="welcome-text">${wordmark}<h1>Be selfish enough to build <em>yourself.</em></h1><p>Put your body, mind, money and time first for a while, without hurting or using anyone else. Small quests, honest numbers, and rest when you need it.</p>
    <div class="row wrap start">${button(`Start your journey ${ICON.arrow}`, 'person', { cls: 'accent' })}${button('See a demo', 'seeDemo')}</div><p class="small">No account. Everything stays on this device.</p></div></section>
  <ul class="pillars full"><li>${ICON.mind}<span><strong>MIND</strong>Three suggestions at most</span></li><li>${ICON.chart}<span><strong>Budget</strong>See the month coming</span></li><li>${ICON.heart}<span><strong>Health-aware</strong>Pain means stop</span></li><li>${ICON.reset}<span><strong>RESET</strong>A calm moment, offline</span></li></ul>
  <div class="full center">${button('Skip and look around', 'skipWelcome', { cls: 'link' })}</div>`;
