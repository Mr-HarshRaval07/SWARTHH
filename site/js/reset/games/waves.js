import { between, canvasGame, glow, sky } from '../canvas.js';

/** An evening sea. A tap sets a small light on the water, and it drifts off when it is ready. */
export function waves(host, { fx }) {
  let lights = [], touched = 0;
  const LAYERS = [['#8fb4c9', 0.5, 9, 0.35, 190], ['#6d9ab8', 0.6, 12, 0.5, 150], ['#4b7da2', 0.71, 15, 0.62, 210], ['#336388', 0.83, 18, 0.75, 260]];
  const height = (n, x, t, h) => { const [, y, rise, pace, long] = LAYERS[n]; return h * y + Math.sin(x / long * 3.4 + t * pace) * rise + Math.sin(x / long * 1.7 - t * pace * 0.6 + n) * rise * 0.6; };
  const add = (x, y, h) => { const n = LAYERS.reduce((best, [, at], i) => (Math.abs(at * h - y) < Math.abs(LAYERS[best][1] * h - y) ? i : best), 0); lights.push({ x, n, age: 0, drift: between(-5, 5) }); if (lights.length > 16) lights.shift(); fx.play('light'); host.dataset.touched = ++touched; };
  return canvasGame(host, 'Slow waves in the evening. Press Space to set a light on the water.', {
    down(p, { h }) { add(p.x, p.y, h); },
    key(k, { w, h }) { if (k !== ' ' && k !== 'Enter') return false; add(between(w * 0.1, w * 0.9), between(h * 0.5, h * 0.9), h); return true; },
    draw(ctx, { w, h, t, dt }) {
      sky(ctx, w, h, [[0, '#5a5f94'], [0.28, '#c78aa0'], [0.5, '#f7c59a']]); glow(ctx, w * 0.66, h * 0.4, Math.min(w, h) * 0.34, '#ffe9bdcc', '#ffd9a000'); ctx.fillStyle = '#fff0cd'; ctx.beginPath(); ctx.arc(w * 0.66, h * 0.4, Math.min(w, h) * 0.055, 0, 7); ctx.fill();
      LAYERS.forEach(([colour], n) => {
        ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, height(n, x, t, h)); ctx.lineTo(w, h); ctx.fill();
        ctx.strokeStyle = '#ffffff40'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = 0; x <= w + 12; x += 12) ctx[x ? 'lineTo' : 'moveTo'](x, height(n, x, t, h)); ctx.stroke();
        for (const l of lights) if (l.n === n) { const y = height(n, l.x, t, h) - 7, a = Math.min(1, l.age * 1.5, Math.max(0, (40 - l.age) / 6)); ctx.globalAlpha = a; glow(ctx, l.x, y, 46, '#ffe3a0b3', '#ffc96b00'); ctx.fillStyle = '#fff4cf'; ctx.beginPath(); ctx.ellipse(l.x, y, 6, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd98a55'; ctx.fillRect(l.x - 3, y + 10, 6, 26); ctx.globalAlpha = 1; }
      });
      for (const l of lights) { l.age += dt; l.x += l.drift * dt; } lights = lights.filter((l) => l.age < 40);
    },
  });
}
