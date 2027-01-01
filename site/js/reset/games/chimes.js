import { canvasGame, glow, sky } from '../canvas.js';

const COUNT = 10, HUE = [262, 244, 222, 200, 178, 158, 48, 36, 18, 350];
/** Hanging bars. Tap one or slide across them. The notes belong to one scale, so every order sounds calm. */
export function chimes(host, { fx }) {
  const bars = Array.from({ length: COUNT }, (_, i) => ({ lit: 0, swing: 0, push: 0, hue: HUE[i] })); let over = -1, me = 4, keys = false, touched = 0, rings = [];
  const ring = (i, x, y) => { const b = bars[i]; b.lit = 1; b.push += 0.9; fx.play('chime', i); rings.push({ x, y, i, age: 0 }); if (rings.length > 14) rings.shift(); host.dataset.touched = ++touched; };
  const which = (p, w) => Math.min(COUNT - 1, Math.max(0, Math.floor((p.x / w) * COUNT)));
  return canvasGame(host, 'Ten chimes. Arrow keys choose one, Space or the numbers 1 to 0 ring them.', {
    down(p, { w }) { keys = false; over = which(p, w); ring(over, p.x, p.y); }, move(p, { w }, pressed) { if (!pressed) return; const i = which(p, w); if (i !== over) { over = i; ring(i, p.x, p.y); } }, up() { over = -1; },
    key(k, { w, h }) {
      keys = true; const hit = (i) => { me = i; ring(i, (i + 0.5) * w / COUNT, h * 0.5); return true; };
      if (k === 'ArrowLeft' || k === 'ArrowRight') { me = Math.min(COUNT - 1, Math.max(0, me + (k === 'ArrowLeft' ? -1 : 1))); return true; }
      if (/^\d$/.test(k)) return hit((Number(k) + 9) % 10); return k === ' ' || k === 'Enter' ? hit(me) : false;
    },
    draw(ctx, { w, h, t, dt }) {
      sky(ctx, w, h, [[0, '#1c1a3d'], [0.55, '#3c3266'], [1, '#7c4f74']]); const gap = w / COUNT, wide = Math.min(30, gap * 0.62), top = h * 0.13;
      ctx.fillStyle = '#d9a66b'; ctx.fillRect(gap * 0.2, top - 16, w - gap * 0.4, 9);
      bars.forEach((b, i) => {
        b.lit = Math.max(0, b.lit - dt * 0.55); b.push += (-b.swing * 14 - b.push * 1.6) * dt; b.swing += b.push * dt; const x = gap * (i + 0.5), long = h * (0.72 - i * 0.042), a = b.swing * 0.06 + Math.sin(t * 0.6 + i) * 0.006;
        ctx.save(); ctx.translate(x, top - 8); ctx.rotate(a); ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
        if (b.lit > 0.02) glow(ctx, 0, 26 + long / 2, long * 0.6, `hsla(${b.hue}, 90%, 75%, ${b.lit * 0.5})`, `hsla(${b.hue}, 90%, 70%, 0)`);
        const g = ctx.createLinearGradient(-wide / 2, 0, wide / 2, 0); g.addColorStop(0, `hsl(${b.hue}, 45%, ${46 + b.lit * 22}%)`); g.addColorStop(0.35, `hsl(${b.hue}, 70%, ${80 + b.lit * 14}%)`); g.addColorStop(1, `hsl(${b.hue}, 45%, ${40 + b.lit * 22}%)`); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-wide / 2, 26, wide, long, wide / 2); ctx.fill();
        if (keys && i === me) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); } ctx.restore();
      });
      rings = rings.filter((r) => (r.age += dt) < 1.6); for (const r of rings) { ctx.strokeStyle = `hsla(${HUE[r.i]}, 90%, 85%, ${0.5 * (1 - r.age / 1.6)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 14 + r.age * 60, 0, 7); ctx.stroke(); }
    },
  });
}
