/** Movement that responds to what just happened. Screens are redrawn whole, so each effect compares before with after. */
import { $, esc } from './common.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const move = (el, frames, options) => (calm.matches || !el ? null : el.animate(frames, { easing: 'cubic-bezier(.2,.8,.2,1)', ...options }));
const COLORS = ['#fbbf24', '#fb7185', '#38bdf8', '#a78bfa', '#34d399'];

/** Remembers bar widths and numbers, to call before a redraw. */
export const snapshot = (root) => ({ bars: [...root.querySelectorAll('.meter i')].map((b) => b.style.width), numbers: [...root.querySelectorAll('[data-n]')].map((n) => Number(n.dataset.n)) });
/** Slides bars and counts numbers from their old values. With no old values they start at zero. */
export function settle(root, before) {
  const bars = [...root.querySelectorAll('.meter i')], numbers = [...root.querySelectorAll('[data-n]')];
  bars.forEach((bar, i) => { let from = before?.bars.length === bars.length ? before.bars[i] : '0%'; if (bar.closest('.gold') && parseFloat(bar.style.width) < parseFloat(from)) from = '0%'; if (from !== bar.style.width) move(bar, [{ width: from }, { width: bar.style.width }], { duration: 700 }); });
  numbers.forEach((el, i) => { const from = before?.numbers.length === numbers.length ? before.numbers[i] : 0; if (from !== Number(el.dataset.n)) countTo(el, from, Number(el.dataset.n)); });
}
function countTo(el, from, to) {
  if (calm.matches) return;
  const start = performance.now(), ms = 700;
  const step = (now) => {
    const t = Math.min(1, (now - start) / ms), eased = 1 - (1 - t) ** 3;
    el.textContent = Math.round(from + (to - from) * eased).toLocaleString();
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  };
  // If frames are paused, the right number is already on the page.
  requestAnimationFrame(step);
}
export const pop = (el) => move(el, [{ transform: 'scale(.5)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 380 });
export const enter = (root) => [...root.children].slice(0, 8).forEach((el, i) => move(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: i * 35, fill: 'backwards' }));
export function hitBoss() {
  move($('.monster'), [0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x}deg)` })), { duration: 420, easing: 'ease-out' });
  move($('.hp'), [{ filter: 'brightness(1.7)' }, { filter: 'none' }], { duration: 420 });
}
export function floatXp(xp, point) {
  if (calm.matches || !point) return;
  const el = Object.assign(document.createElement('b'), { className: 'float-xp', textContent: `+${xp} XP` });
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${Math.min(innerWidth - 50, Math.max(50, point.x))}px`; el.style.top = `${point.y}px`;
  document.body.append(el);
  move(el, [{ opacity: 0, transform: 'translate(-50%, 0) scale(.7)' }, { opacity: 1, transform: 'translate(-50%, -28px) scale(1.15)', offset: 0.25 }, { opacity: 0, transform: 'translate(-50%, -90px) scale(1)' }], { duration: 1100 });
  setTimeout(() => el.remove(), 1100);
}
function confetti(box) {
  for (let i = 0; i < 44; i++) {
    const bit = document.createElement('i'), angle = Math.random() * Math.PI * 2, far = 120 + Math.random() * 240, x = Math.cos(angle) * far, y = Math.sin(angle) * far - 90;
    bit.className = 'bit'; bit.style.background = COLORS[i % COLORS.length]; box.append(bit);
    move(bit, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * 1.1}px, ${y + 320}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }], { duration: 1700 + Math.random() * 700, fill: 'forwards' });
  }
}
let closing;
export function celebrate(symbol, title, detail, rank) {
  const box = $('#celebrate');
  clearTimeout(closing);
  box.innerHTML = `<div class="prize"><div class="rank r-${rank}">${esc(symbol)}</div><h2>${esc(title)}</h2>${detail ? `<p>${esc(detail)}</p>` : ''}</div>`;
  if (!calm.matches) confetti(box);
  move($('.prize', box), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 480 });
  move($('.rank', box), [{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }], { duration: 900, delay: 150 });
  const close = () => { clearTimeout(closing); box.innerHTML = ''; };
  box.onclick = close;
  closing = setTimeout(close, 3200);
}
