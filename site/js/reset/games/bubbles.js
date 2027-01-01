import { between, canvasGame, sky } from '../canvas.js';

export function bubbles(host, { fx }) {
  let list = [], drops = [], touched = 0;
  const make = ({ w, h }, anywhere) => ({ r: between(22, 58), x: between(30, w - 30), y: anywhere ? between(0, h) : h + 70, speed: between(12, 26), sway: between(0, 7), tint: between(190, 320) });
  function pop(b, size) {
    if (!b) return;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; drops.push({ x: b.x + Math.cos(a) * b.r * 0.8, y: b.y + Math.sin(a) * b.r * 0.8, vx: Math.cos(a) * 46, vy: Math.sin(a) * 46 - 18, life: 1, tint: b.tint }); }
    fx.play('bubble', (b.r - 22) / 36); drops.push({ ring: true, x: b.x, y: b.y, r: b.r, life: 1 });
    list = list.map((x) => (x === b ? make(size, false) : x)); host.dataset.touched = ++touched;
  }
  return canvasGame(host, 'Bubbles floating up slowly. Press Space to pop one.', {
    resize(size) { list = Array.from({ length: Math.max(9, Math.min(20, Math.round((size.w * size.h) / 26_000))) }, () => make(size, true)); },
    down(p, size) { pop(list.findLast((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 8), size); },
    key(k, size) { if (k !== ' ' && k !== 'Enter') return false; pop([...list].filter((b) => b.y > 0 && b.y < size.h).sort((a, b) => a.y - b.y)[0], size); return true; },
    draw(ctx, { w, h, t, dt }) {
      sky(ctx, w, h, [[0, '#5f8ff0'], [0.6, '#a5bdf5'], [1, '#efd9e6']]);
      ctx.fillStyle = '#ffffff66'; for (let i = 0; i < 5; i++) { const x = ((i * w) / 4 + t * 4) % (w + 240) - 120; ctx.beginPath(); ctx.ellipse(x, h * 0.93 - (i % 2) * 24, 130, 46, 0, 0, 7); ctx.fill(); }
      list.forEach((b, i) => {
        b.y -= b.speed * dt; if (b.y < -80) list[i] = make({ w, h }, false);
        const x = (b.x += Math.sin(t * 0.7 + b.sway) * dt * 9), g = ctx.createRadialGradient(x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, x, b.y, b.r);
        g.addColorStop(0, '#fffffff0'); g.addColorStop(0.35, `hsla(${b.tint}, 90%, 85%, .22)`); g.addColorStop(0.85, `hsla(${b.tint + 50}, 90%, 80%, .35)`); g.addColorStop(1, '#ffffffcc');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffffe6'; ctx.beginPath(); ctx.ellipse(x - b.r * 0.38, b.y - b.r * 0.42, b.r * 0.2, b.r * 0.1, -0.66, 0, 7); ctx.fill();
      });
      drops = drops.filter((d) => (d.life -= dt * 1.3) > 0);
      for (const d of drops) {
        if (d.ring) { ctx.strokeStyle = `rgba(255,255,255,${d.life * 0.7})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1.35 - d.life * 0.35), 0, 7); ctx.stroke(); continue; }
        d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 60 * dt; ctx.fillStyle = `hsla(${d.tint}, 90%, 92%, ${d.life})`; ctx.beginPath(); ctx.arc(d.x, d.y, 2.6, 0, 7); ctx.fill();
      }
    },
  });
}
