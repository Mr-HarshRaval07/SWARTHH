import { between, canvasGame, glow, sky } from '../canvas.js';

/** A window on a rainy evening. Drops gather and run down slowly, and a finger wipes the mist away until it comes back. */
export function rain(host, { fx }) {
  const view = document.createElement('canvas'), mist = document.createElement('canvas'), v = view.getContext('2d'), m = mist.getContext('2d');
  let drops = [], streaks = [], touched = 0, finger = null, at = { x: 0, y: 0 };
  const drop = (w, h, r = between(1.5, 5), x = between(0, w), y = between(0, h)) => ({ x, y, r, speed: 0, wait: between(0, 9), lean: between(-1, 1) });
  const fog = (w, h, amount) => { m.globalCompositeOperation = 'source-over'; m.fillStyle = `rgba(206, 217, 232, ${amount})`; m.fillRect(0, 0, w, h); };
  function wipe(x, y, r = 30) { m.globalCompositeOperation = 'destination-out'; const g = m.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); }
  function scene({ w, h }) {
    sky(v, w, h, [[0, '#33415f'], [0.55, '#5b6583'], [1, '#6b5f70']]);
    for (let i = 0; i < 26; i++) { const tint = [32, 42, 20, 200, 350][i % 5], r = between(12, 42); glow(v, between(0, w), between(h * 0.42, h * 0.95), r, `hsla(${tint}, 85%, 72%, ${between(0.25, 0.6)})`, `hsla(${tint}, 85%, 65%, 0)`); }
    v.fillStyle = '#24304a99'; for (let x = -20; x < w + 40; x += between(40, 80)) { const t = between(h * 0.12, h * 0.3); v.beginPath(); v.ellipse(x, h, between(40, 80), t, 0, 0, 7); v.fill(); }
  }
  const tap = (x, y, { w, h }) => { drops.push(drop(w, h, between(6, 10), x, y)); if (drops.length > 170) drops.shift(); fx.play('drip'); host.dataset.touched = ++touched; };
  return canvasGame(host, 'A window in the rain. Use the arrow keys to wipe the glass and Space to add a drop.', {
    resize(size) { const { w, h } = size; for (const c of [view, mist]) { c.width = w; c.height = h; } scene(size); m.clearRect(0, 0, w, h); fog(w, h, 0.34); drops = Array.from({ length: Math.min(120, Math.round((w * h) / 3400)) }, () => drop(w, h)); streaks = Array.from({ length: 34 }, () => ({ x: between(0, w), y: between(0, h), l: between(14, 34), s: between(260, 420) })); at = { x: w / 2, y: h / 2 }; },
    down(p, size) { finger = p; wipe(p.x, p.y); tap(p.x, p.y, size); }, up() { finger = null; },
    move(p, size, pressed) { if (!pressed) return; const from = finger ?? p; fx.brush('glass', Math.hypot(p.x - from.x, p.y - from.y)); const n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 10)); for (let i = 1; i <= n; i++) wipe(from.x + ((p.x - from.x) * i) / n, from.y + ((p.y - from.y) * i) / n); finger = p; host.dataset.touched = ++touched; },
    key(k, size) { const by = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] }[k]; if (by) { at = { x: Math.min(size.w, Math.max(0, at.x + by[0])), y: Math.min(size.h, Math.max(0, at.y + by[1])) }; wipe(at.x, at.y); host.dataset.touched = ++touched; return true; } if (k !== ' ' && k !== 'Enter') return false; tap(between(0, size.w), between(0, size.h * 0.6), size); return true; },
    draw(ctx, { w, h, dt, calm }) {
      ctx.drawImage(view, 0, 0, w, h);
      if (!calm) { ctx.strokeStyle = '#dfe9f538'; ctx.lineWidth = 1; ctx.beginPath(); for (const s of streaks) { s.y += s.s * dt; if (s.y > h + 40) { s.y = -40; s.x = between(0, w); } ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 2, s.y + s.l); } ctx.stroke(); }
      // The mist comes back a little at a time, up to the same thickness as before.
      if (Math.random() < dt * 5) { const data = 0.0045; m.globalCompositeOperation = 'source-over'; m.fillStyle = `rgba(206, 217, 232, ${data * 4})`; m.fillRect(0, 0, w, h); if (Math.random() < 0.3) { m.globalCompositeOperation = 'destination-out'; m.fillStyle = 'rgba(0,0,0,.035)'; m.fillRect(0, 0, w, h); } }
      ctx.drawImage(mist, 0, 0, w, h);
      if (drops.length < 120 && Math.random() < dt * 5) drops.push(drop(w, h, between(1.5, 4)));
      for (const d of drops) {
        d.r += dt * 0.09; if (d.r > 5.2) { d.wait -= dt; if (d.wait < 0) { d.speed = Math.min(70, d.speed + dt * 22); d.y += d.speed * dt; d.x += Math.sin(d.y / 26 + d.lean) * dt * 5; wipe(d.x, d.y, d.r * 1.3); if (Math.random() < dt * 0.5) { d.wait = between(0.5, 3); d.speed = 0; } } }
        if (d.y > h + 20) Object.assign(d, drop(w, h, between(1.5, 4), between(0, w), between(0, h * 0.5)));
      }
      for (const d of drops) {
        const long = d.r * (1 + d.speed / 110), g = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.4, 0, d.x, d.y, long * 1.1);
        g.addColorStop(0, '#ffffffd9'); g.addColorStop(0.35, '#cfdcee59'); g.addColorStop(1, '#1b26408c'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, long, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#2b2430'; ctx.fillRect(0, 0, w, 9); ctx.fillRect(0, h - 16, w, 16); ctx.fillRect(0, 0, 9, h); ctx.fillRect(w - 9, 0, 9, h); ctx.fillRect(w / 2 - 4, 0, 8, h);
    },
  });
}
