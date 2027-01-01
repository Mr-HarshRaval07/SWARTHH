import { between, canvasGame, tools } from '../canvas.js';

export function zen(host, { fx }) {
  // Positions are kept as shares of the picture, so turning the phone keeps the garden.
  let strokes = [], stones = [], tool = 'rake', held = null, current = null, dirty = true, touched = 0;
  const sand = document.createElement('canvas'), sctx = sand.getContext('2d'), me = { x: 0.5, y: 0.5 }, speck = Array.from({ length: 1400 }, () => [Math.random(), Math.random(), Math.random() > 0.5]);
  const mark = () => { host.dataset.touched = ++touched; };
  const stoneAt = (p, { w, h }) => stones.findLast((s) => Math.hypot(s.x * w - p.x, (s.y * h - p.y) * 1.5) < s.r);
  function place(p, { w, h }) { const s = { x: p.x / w, y: p.y / h, r: between(24, 46), shade: between(80, 120), lean: between(-0.2, 0.2) }; if (stones.length >= 14) stones.shift(); stones.push(s); fx.play('stone'); mark(); return s; }
  function paint({ w, h }) {
    sand.width = w; sand.height = h; const g = sctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ecd4ad'); g.addColorStop(1, '#d8b482'); sctx.fillStyle = g; sctx.fillRect(0, 0, w, h);
    for (const [x, y, light] of speck) { sctx.fillStyle = light ? '#fff3d655' : '#a57a4b33'; sctx.fillRect(x * w, y * h, 1.6, 1.6); }
    strokes.forEach((s) => rake(s, { w, h })); dirty = false;
  }
  function rake(points, { w, h }, from = 1) {
    for (let i = Math.max(1, from); i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], dx = (bx - ax) * w, dy = (by - ay) * h, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for (let k = -2; k <= 2; k++) for (const [shift, color] of [[0, '#b98f5e'], [2, '#fbe9c8']]) { sctx.strokeStyle = color; sctx.lineWidth = 2; sctx.lineCap = 'round'; sctx.beginPath(); sctx.moveTo(ax * w + nx * (k * 9 + shift), ay * h + ny * (k * 9 + shift)); sctx.lineTo(bx * w + nx * (k * 9 + shift), by * h + ny * (k * 9 + shift)); sctx.stroke(); }
    }
  }
  function draw1(p, size) { const x = p.x / size.w, y = p.y / size.h, last = current.at(-1); if (last && Math.hypot((last[0] - x) * size.w, (last[1] - y) * size.h) < 5) return; if (last) fx.brush('sand', Math.hypot((last[0] - x) * size.w, (last[1] - y) * size.h)); current.push([x, y]); rake(current, size, current.length - 1); }
  const stopTools = tools(host, [['rake', 'Rake', true], ['stone', 'Stone', false], ['smooth', 'Smooth the sand']], (id) => { if (id === 'smooth') { strokes = []; dirty = true; fx.play('smooth'); } else tool = id; });
  const stop = canvasGame(host, 'A sand garden. Arrow keys move, Space rakes or places a stone.', {
    resize() { dirty = true; },
    down(p, size) { held = stoneAt(p, size); if (held) return; if (tool === 'stone') held = place(p, size); else { current = []; strokes.push(current); if (strokes.length > 80) { strokes.shift(); dirty = true; } draw1(p, size); mark(); } },
    move(p, size, pressed) { me.x = p.x / size.w; me.y = p.y / size.h; if (!pressed) return; if (held) { held.x = me.x; held.y = me.y; } else if (current) draw1(p, size); },
    up() { held = null; current = null; },
    key(k, size) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (k === ' ') { const p = { x: me.x * size.w, y: me.y * size.h }; if (tool === 'stone') place(p, size); else if (current) current = null; else { current = []; strokes.push(current); draw1(p, size); mark(); } return true; }
      if (!d) return false;
      me.x = Math.min(1, Math.max(0, me.x + d[0] * 0.04)); me.y = Math.min(1, Math.max(0, me.y + d[1] * 0.04)); if (current) draw1({ x: me.x * size.w, y: me.y * size.h }, size); return true;
    },
    draw(ctx, size) {
      const { w, h } = size; if (dirty) paint(size); ctx.drawImage(sand, 0, 0, w, h);
      for (const s of stones) {
        const x = s.x * w, y = s.y * h; ctx.fillStyle = '#00000030'; ctx.beginPath(); ctx.ellipse(x + 6, y + s.r * 0.42, s.r * 1.06, s.r * 0.44, 0, 0, 7); ctx.fill();
        const g = ctx.createRadialGradient(x - s.r * 0.3, y - s.r * 0.35, 2, x, y, s.r * 1.1); g.addColorStop(0, `rgb(${s.shade + 62},${s.shade + 62},${s.shade + 68})`); g.addColorStop(1, `rgb(${s.shade - 32},${s.shade - 32},${s.shade - 24})`); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, s.r, s.r * 0.66, s.lean, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = '#6b433866'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(me.x * w, me.y * h, 9, 0, 7); ctx.stroke();
    },
  });
  return () => { stop(); stopTools(); };
}
