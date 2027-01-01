import { KNOWLEDGE } from '../data/knowledge.js';
import { ICON, esc } from './common.js';

const entry = (id, t, i) => `<details class="fact" id="know-${id}-${i}"><summary>${esc(t.ask)}</summary><p>${esc(t.say)}</p>${t.source ? `<p class="muted small">Source: <a href="${t.source[1]}" target="_blank" rel="noopener noreferrer">${esc(t.source[0])}</a></p>` : ''}</details>`;
const facts = (id) => KNOWLEDGE[id][1].map((t, i) => entry(id, t, i)).join('');
/** "Good to know" at the end of a screen: questions first, answers only when wanted. */
export const goodToKnow = (id) => `<section class="card stack tight full know" id="know-${id}"><div class="row"><h2>${ICON.bulb} Good to know</h2><a class="link small" href="#learn">All topics</a></div><div>${facts(id)}</div></section>`;
export function learnScreen() {
  return `<header class="full"><h1>Good to know</h1><p class="muted">Short answers about habits, training, money, sleep and calm. Tap a question to open it.</p></header>
  ${Object.entries(KNOWLEDGE).map(([id, [name]]) => `<section class="card stack tight know" id="topic-${id}"><h2>${name}</h2><div>${facts(id)}</div></section>`).join('')}
  <p class="full">Didn't find your answer? <a href="#profile">Talk to Harsh</a> in Profile.</p>
  <p class="muted small full">General information, not medical or financial advice. Links to sources need the internet. Everything else here works offline.</p>`;
}
