import { between, canvasGame, glow, sky } from '../canvas.js';

export function firefly(host, { fx }) {
  const me = { x: 80, y: 80 }, aim = { x: 80, y: 80 }, others = Array.from({ length: 16 }, () => ({ x: Math.random(), y: between(0.2, 0.9), p: between(0, 7), s: between(0.3, 0.8) })), stars = Array.from({ length: 50 }, () => [Math.random(), Math.random() * 0.45, between(0.5, 1.6)]), grass = Array.from({ length: 60 }, () => [Math.random(), between(30, 95), between(-0.35, 0.35)]);
  let warmth = 0, was = false, sang = -9, trail = [], touched = 0;
  return canvasGame(host, 'A night garden. Follow the brightest firefly with the arrow keys.', {
    resize({ w, h }) { aim.x = me.x = w / 2; aim.y = me.y = h * 0.7; },
    down(p) { aim.x = p.x; aim.y = p.y; }, move(p) { aim.x = p.x; aim.y = p.y; },
    key(k, { w, h }) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return false; aim.x = Math.min(w, Math.max(0, aim.x + d[0] * 34)); aim.y = Math.min(h, Math.max(0, aim.y + d[1] * 34)); return true; },
    draw(ctx, { w, h, t, dt }) {
      sky(ctx, w, h, [[0, '#0d1a3a'], [0.6, '#123a43'], [1, '#0a2322']]);
      ctx.fillStyle = '#ffffffb0'; for (const [x, y, r] of stars) ctx.fillRect(x * w, y * h, r, r);
      ctx.fillStyle = '#0c2c34'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * 0.68 + Math.sin(x / 90) * 26 + Math.sin(x / 37) * 9); ctx.lineTo(w, h); ctx.fill();
      // A slow path that never repeats exactly and stays well inside the picture.
      const gx = w * (0.5 + 0.36 * Math.sin(t * 0.23) + 0.06 * Math.sin(t * 0.61)), gy = h * (0.46 + 0.27 * Math.sin(t * 0.31 + 1.2));
      me.x += (aim.x - me.x) * Math.min(1, dt * 5); me.y += (aim.y - me.y) * Math.min(1, dt * 5);
      const near = Math.hypot(me.x - gx, me.y - gy) < 95; warmth += ((near ? 1 : 0) - warmth) * dt * 0.9; if (near && !was && t - sang > 1.5) { sang = t; fx.play('glow'); } was = near; if (near) host.dataset.touched = ++touched;
      for (const o of others) { const x = o.x * w + Math.sin(t * o.s + o.p) * 40, y = o.y * h + Math.cos(t * o.s * 0.8 + o.p) * 26, a = 0.25 + 0.3 * Math.sin(t * 1.1 + o.p) + warmth * 0.4; if (a > 0.05) glow(ctx, x, y, 12 + warmth * 10, `rgba(255,236,140,${Math.min(0.95, a)})`, 'rgba(255,210,80,0)'); }
      trail.push([gx, gy]); if (trail.length > 70) trail.shift();
      trail.forEach(([x, y], i) => glow(ctx, x, y, 9, `rgba(255,220,110,${(i / trail.length) * 0.12 * (1 + warmth)})`, 'rgba(255,210,80,0)'));
      glow(ctx, me.x, me.y, 70, `rgba(160,200,255,${0.16 + warmth * 0.1})`, 'rgba(160,200,255,0)');
      glow(ctx, gx, gy, 62 + warmth * 46, 'rgba(255,214,70,.55)', 'rgba(255,200,60,0)'); glow(ctx, gx, gy, 13, '#fffbe0', 'rgba(255,230,110,0)');
      ctx.strokeStyle = '#0b2c2a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const [x, len, lean] of grass) { const sway = Math.sin(t * 0.8 + x * 9) * 5; ctx.beginPath(); ctx.moveTo(x * w, h + 4); ctx.quadraticCurveTo(x * w + lean * len * 0.4, h - len * 0.6, x * w + lean * len + sway, h - len); ctx.stroke(); }
    },
  });
}
