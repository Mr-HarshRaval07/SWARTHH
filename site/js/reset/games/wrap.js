import { canvasGame, sky, tools } from '../canvas.js';

/** A sheet of bubble wrap. Tap or slide to pop. A finished sheet slides away and a fresh one takes its place. */
export function wrap(host, { fx }) {
  let cells = [], cols = 1, r = 30, touched = 0, fresh = 0, me = -1, keys = false;
  function lay({ w, h }) {
    r = Math.max(24, Math.min(36, Math.sqrt((w * h) / 200))); cols = Math.max(3, Math.floor((w - r) / (r * 2.15))); const gap = (w - r) / cols, down = gap * 0.9, rows = Math.max(3, Math.floor((h - r) / down)), top = (h - rows * down) / 2;
    cells = Array.from({ length: rows * cols }, (_, i) => { const row = Math.floor(i / cols); return { x: gap * (i % cols + 0.5) + (row % 2 ? r : 0), y: top + down * (row + 0.5), popped: 0, turn: Math.random() * 6.28 }; }); r = Math.min(r, gap / 2 - 2, down / 2 - 1); me = -1;
  }
  function sheet(size) { lay(size); fresh = 1; fx.play('sheet'); }
  function pop(c, size) { if (!c || c.popped || fresh > 0.5) return; c.popped = 1; fx.play('wrap'); navigator.vibrate?.(8); host.dataset.touched = ++touched; if (cells.every((x) => x.popped)) setTimeout(() => { if (host.isConnected && cells.every((x) => x.popped)) sheet(size); }, 700); }
  const at = (p) => cells.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < r + 3); let area = { w: 1, h: 1 };
  const stopTools = tools(host, [['sheet', 'Fresh sheet']], () => sheet(area));
  const stop = canvasGame(host, 'A sheet of bubble wrap. Arrow keys move, Space pops.', {
    resize(size) { area = { ...size }; lay(size); },
    down(p, size) { keys = false; pop(at(p), size); }, move(p, size, pressed) { if (pressed) pop(at(p), size); },
    key(k, size) {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[k]; keys = true;
      if (by) { me = me < 0 ? 0 : Math.min(cells.length - 1, Math.max(0, me + by)); return true; }
      if (k !== ' ' && k !== 'Enter') return false; if (me < 0) me = 0; pop(cells[me], size); return true;
    },
    draw(ctx, { w, h, dt }) {
      sky(ctx, w, h, [[0, '#8f86c9'], [0.6, '#c79cc0'], [1, '#f0bfa8']]); fresh = Math.max(0, fresh - dt * 2.4); ctx.save(); ctx.translate(0, -h * fresh ** 2); ctx.fillStyle = '#ffffff2e'; ctx.fillRect(0, 0, w, h);
      cells.forEach((c, i) => {
        if (c.popped) {
          ctx.fillStyle = '#4a3c7026'; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffffff73'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.stroke();
          ctx.beginPath(); for (let n = 0; n < 3; n++) { const a = c.turn + n * 2.1; ctx.moveTo(c.x + Math.cos(a) * r * 0.75, c.y + Math.sin(a) * r * 0.75); ctx.quadraticCurveTo(c.x + Math.cos(a + 1) * r * 0.3, c.y + Math.sin(a + 1) * r * 0.3, c.x + Math.cos(a + 2.4) * r * 0.6, c.y + Math.sin(a + 2.4) * r * 0.6); } ctx.stroke();
        } else {
          ctx.fillStyle = '#3b2e6030'; ctx.beginPath(); ctx.arc(c.x + 2, c.y + 4, r, 0, 7); ctx.fill(); const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, r * 0.08, c.x, c.y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#ffffff8c'); g.addColorStop(0.8, '#ffffff40'); g.addColorStop(1, '#ffffffb3'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fill();
        }
        if (keys && i === me) { ctx.strokeStyle = '#2b1f4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, r + 2, 0, 7); ctx.stroke(); }
      }); ctx.restore();
    },
  });
  return () => { stop(); stopTools(); };
}
