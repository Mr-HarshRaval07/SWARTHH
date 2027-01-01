import { between, canvasGame, glow, sky, tools } from '../canvas.js';

export function tree(host, { fx }) {
  // The shape is drawn once from fixed random numbers. Growing only reveals more of it.
  const branches = [], extras = [];
  (function grow(x, y, angle, len, depth) {
    const x2 = x + Math.cos(angle) * len, y2 = y + Math.sin(angle) * len; branches.push({ x, y, x2, y2, depth, leaf: depth > 3, hue: between(82, 118), light: between(34, 50), order: between(0, 1) });
    if (depth < 8) { grow(x2, y2, angle - between(0.2, 0.5), len * between(0.72, 0.84), depth + 1); grow(x2, y2, angle + between(0.2, 0.5), len * between(0.72, 0.84), depth + 1); }
  })(0, 0, -Math.PI / 2, 0.24, 0);
  let life = 0.32, bloom = 0, wind = 0.2, night = 0, wantNight = 0, falling = [], touched = 0;
  const mark = () => { host.dataset.touched = ++touched; };
  const stopTools = tools(host, [['water', 'Water'], ['sun', 'Sunshine'], ['wind', 'Breeze'], ['night', 'Day or night']], (id) => { mark(); fx.play(id); if (id === 'water') life = Math.min(1, life + 0.09); if (id === 'sun') bloom = Math.min(1, bloom + 0.12); if (id === 'wind') { wind = Math.min(1.6, wind + 0.7); for (let i = 0; i < 8; i++) falling.push({ x: between(0.25, 0.75), y: between(0.2, 0.5), vx: between(0.03, 0.1), p: between(0, 7) }); } if (id === 'night') wantNight = wantNight ? 0 : 1; });
  const stop = canvasGame(host, 'A tree that grows. Use the buttons, or press Space to add a flower.', {
    down(p, { w, h }) { extras.push({ x: p.x / w, y: p.y / h, bird: p.y < h * 0.55, hue: between(330, 400), born: null }); fx.play(p.y < h * 0.55 ? 'bird' : 'flower'); if (extras.length > 30) extras.shift(); mark(); },
    key(k) { if (k !== ' ' && k !== 'Enter') return false; extras.push({ x: between(0.08, 0.92), y: between(0.84, 0.97), bird: false, hue: between(330, 400), born: null }); fx.play('flower'); if (extras.length > 30) extras.shift(); mark(); return true; },
    draw(ctx, { w, h, t, dt }) {
      life = Math.min(1, life + dt * 0.004); wind += (0.2 - wind) * dt * 0.35; night += (wantNight - night) * dt * 0.9;
      sky(ctx, w, h, [[0, '#f8c98c'], [0.65, '#f4a988'], [1, '#c77e77']]); ctx.globalAlpha = night; sky(ctx, w, h, [[0, '#141b3d'], [0.7, '#36406e'], [1, '#4a4668']]); ctx.globalAlpha = 1;
      glow(ctx, w * 0.72, h * 0.24, Math.min(w, h) * 0.36, night > 0.5 ? 'rgba(220,230,255,.5)' : 'rgba(255,244,205,.95)', 'rgba(255,240,200,0)');
      ctx.fillStyle = night > 0.5 ? '#3c5145' : '#7b9a62'; ctx.beginPath(); ctx.ellipse(w * 0.3, h * 1.02, w * 0.75, h * 0.24, 0, 0, 7); ctx.fill(); ctx.fillStyle = night > 0.5 ? '#2c4037' : '#5d7f50'; ctx.beginPath(); ctx.ellipse(w * 0.7, h * 1.06, w * 0.8, h * 0.24, 0, 0, 7); ctx.fill();
      const size = Math.min(w * 0.95, h) * 0.86, bx = w / 2, by = h * 0.9, sway = (x, y, d) => [bx + x * size + Math.sin(t * 1.1 + y * 5) * d * d * 0.42 * wind, by + y * size];
      ctx.lineCap = 'round';
      for (const b of branches) { if (b.depth > life * 9.5) continue; const [ax, ay] = sway(b.x, b.y, b.depth), [cx, cy] = sway(b.x2, b.y2, b.depth + 1); ctx.strokeStyle = night > 0.5 ? '#2a1d22' : '#5b3a33'; ctx.lineWidth = Math.max(1, size * 0.034 * 0.72 ** b.depth); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.stroke(); }
      for (const b of branches) {
        if (!b.leaf || b.depth > life * 9.5 || b.order > life * 1.15) continue; const [x, y] = sway(b.x2, b.y2, b.depth + 1);
        ctx.fillStyle = `hsla(${b.hue}, 34%, ${b.light - night * 16}%, .82)`; ctx.beginPath(); ctx.arc(x, y, size * 0.021 * (0.7 + b.order * 0.7), 0, 7); ctx.fill();
        if (b.order < bloom * 0.45) { ctx.fillStyle = '#ffd5dc'; ctx.beginPath(); ctx.arc(x + 3, y - 3, size * 0.0085, 0, 7); ctx.fill(); }
      }
      for (const e of extras) {
        e.born ??= t; const s = Math.min(1, (t - e.born) * 1.6), x = e.x * w, y = e.y * h;
        if (e.bird) { const bob = Math.sin(t * 1.4 + e.x * 9) * 3; ctx.strokeStyle = night > 0.5 ? '#dfe5ff' : '#4a2f33'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 11 * s, y + bob - 4); ctx.quadraticCurveTo(x - 4, y + bob - 9, x, y + bob); ctx.quadraticCurveTo(x + 4, y + bob - 9, x + 11 * s, y + bob - 4); ctx.stroke(); }
        else { ctx.strokeStyle = '#3f6b3f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 15 * s); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = `hsl(${e.hue % 360}, 80%, 76%)`; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.257) * 5 * s, y + Math.sin(i * 1.257) * 5 * s, 3.8 * s, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.arc(x, y, 3 * s, 0, 7); ctx.fill(); }
      }
      falling = falling.filter((f) => f.y < 1); for (const f of falling) { f.x += f.vx * dt; f.y += dt * 0.07; ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.ellipse(f.x * w + Math.sin(t * 2 + f.p) * 14, f.y * h, 5, 2.6, Math.sin(t * 2 + f.p), 0, 7); ctx.fill(); }
    },
  });
  return () => { stop(); stopTools(); };
}
