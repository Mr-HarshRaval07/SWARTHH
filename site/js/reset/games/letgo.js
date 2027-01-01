import { between, canvasGame, glow, sky } from '../canvas.js';
import { soundsUrgent } from '../content.js';

const LAST = 15;
/** A worry goes on a paper boat and floats away. The words are only ever in the box and on the picture: nothing stores them. */
export function letgo(host, { fx, help }) {
  let boats = [], touched = 0;
  const form = document.createElement('form'); form.className = 'letgo stack tight';
  form.innerHTML = `<section class="card alert stack" data-urgent hidden>${help}<p class="small">Some words here suggested you may be in danger. This was noticed on this device only, and nobody was told.</p></section><div class="addline"><input maxlength="140" autocomplete="off" enterkeyhint="done" placeholder="What is on your mind?" aria-label="What is on your mind?"><button class="btn accent">Let it float away</button></div><p class="small hint-line" role="status"></p>`;
  host.after(form); const input = form.querySelector('input'), urgent = form.querySelector('[data-urgent]'), said = form.querySelector('[role=status]');
  const wrapped = (text) => { const out = ['']; for (const word of text.split(/\s+/)) { if (`${out.at(-1)} ${word}`.length > 24 && out.at(-1)) out.push(''); out[out.length - 1] = `${out.at(-1)} ${word}`.trim(); } return out.slice(0, 6).map((l) => (l.length > 30 ? `${l.slice(0, 29)}…` : l)); };
  function launch(text) { boats.push({ age: 0, words: text ? wrapped(text) : [], side: between(-0.16, 0.16), sway: between(0, 7), gone: false }); if (boats.length > 6) boats.shift(); fx.play('boat'); said.textContent = text ? 'It is on its way. You don\'t have to hold it right now.' : 'An empty boat is fine too.'; host.dataset.touched = ++touched; }
  input.oninput = () => { if (soundsUrgent(input.value)) urgent.hidden = false; };
  form.onsubmit = (e) => { e.preventDefault(); const text = input.value.trim(); input.value = ''; launch(text); };
  const stop = canvasGame(host, 'A quiet river in the evening. Write a worry below, and a paper boat carries it away.', {
    down() { input.focus(); }, key(k) { if (k !== ' ' && k !== 'Enter') return false; launch(''); return true; },
    draw(ctx, { w, h, t, dt }) {
      const far = h * 0.34; sky(ctx, w, h, [[0, '#39406f'], [0.2, '#a5739a'], [0.34, '#f6bd92']]); glow(ctx, w * 0.5, far, Math.min(w, h) * 0.4, '#ffe9bdd0', '#ffd9a000');
      ctx.fillStyle = '#4b466f'; ctx.beginPath(); ctx.moveTo(0, far); for (let x = 0; x <= w + 16; x += 16) ctx.lineTo(x, far - 16 - Math.sin(x / 70) * 9 - Math.sin(x / 31) * 5); ctx.lineTo(w, far); ctx.fill();
      const g = ctx.createLinearGradient(0, far, 0, h); g.addColorStop(0, '#f3b692'); g.addColorStop(0.3, '#8f7fa8'); g.addColorStop(1, '#33416f'); ctx.fillStyle = g; ctx.fillRect(0, far, w, h - far);
      for (let i = 0; i < 26; i++) { const s = ((i * 0.377 + t * 0.012) % 1) ** 1.7, y = far + (h - far) * s, x = ((i * 137.5) % 100) / 100 * w + Math.sin(t * 0.5 + i) * 10; ctx.fillStyle = `rgba(255, 236, 214, ${0.1 + s * 0.16})`; ctx.fillRect(x, y, 14 + s * 52, 1 + s * 1.5); }
      for (const side of [-1, 1]) { ctx.fillStyle = '#2c3350'; ctx.beginPath(); const x0 = side < 0 ? 0 : w; ctx.moveTo(x0, far); ctx.lineTo(x0 - side * w * 0.3, far); ctx.quadraticCurveTo(x0 - side * w * 0.05, far + (h - far) * 0.3, x0, h * 0.86); ctx.fill(); }
      boats = boats.filter((b) => b.age < LAST);
      for (const b of boats.toReversed()) {
        b.age += dt; const p = Math.min(1, b.age / LAST), ease = 1 - (1 - p) ** 1.7, s = 1 - ease * 0.93, x = w / 2 + b.side * w * (1 - ease * 0.6) + Math.sin(t * 0.8 + b.sway) * 14 * s, y = h * 0.84 - (h * 0.84 - far - 4) * ease + Math.sin(t * 1.7 + b.sway) * 3 * s, u = Math.min(w, 420) * 0.21 * s;
        if (!b.gone && p > 0.82) { b.gone = true; b.words = []; fx.play('away'); }
        ctx.globalAlpha = Math.min(1, b.age * 2, (1 - p) * 5); glow(ctx, x, y, u * 2, '#ffe9bd59', '#ffe9bd00'); ctx.fillStyle = '#1e284a55'; ctx.beginPath(); ctx.ellipse(x, y + u * 0.42, u * 1.05, u * 0.14, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.1 + b.sway) * 0.05); ctx.fillStyle = '#f2e6d4'; ctx.beginPath(); ctx.moveTo(0, -u * 0.95); ctx.lineTo(u * 0.55, u * 0.05); ctx.lineTo(-u * 0.55, u * 0.05); ctx.fill(); ctx.fillStyle = '#ddcbb2'; ctx.beginPath(); ctx.moveTo(0, -u * 0.95); ctx.lineTo(u * 0.55, u * 0.05); ctx.lineTo(0, u * 0.05); ctx.fill();
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(-u * 1.1, -u * 0.12); ctx.lineTo(0, u * 0.1); ctx.lineTo(u * 1.1, -u * 0.12); ctx.lineTo(u * 0.66, u * 0.42); ctx.lineTo(-u * 0.66, u * 0.42); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
        const clear = Math.min(1, b.age * 2, Math.max(0, (6 - b.age) / 3)); if (b.words.length && clear > 0) { ctx.fillStyle = `rgba(255, 250, 240, ${clear})`; ctx.font = `600 ${Math.max(13, Math.min(18, w / 24))}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.shadowColor = '#1b1838'; ctx.shadowBlur = 8; const step = Math.min(18, w / 24) * 1.35; b.words.forEach((l, i) => ctx.fillText(l, w / 2, y - u * 1.25 - (b.words.length - 1 - i) * step)); ctx.shadowBlur = 0; }
      }
    },
  });
  return () => { input.value = ''; boats = []; stop(); form.remove(); };
}
