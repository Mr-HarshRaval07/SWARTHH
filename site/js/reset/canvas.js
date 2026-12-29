/**
 * Shared base for the canvas games: sharp on every screen, pauses when hidden, and cleans up after itself.
 * A game gives draw(ctx, { w, h, t, dt }) and may give down, move, up and key. `calm` means the user asked for less motion.
 */
export function canvasGame(host, label, game) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', label); host.append(canvas);
  const size = { w: 1, h: 1 };
  let frame = 0, last = performance.now(), t = 0;
  function fit() {
    const box = host.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    size.w = Math.max(1, box.width); size.h = Math.max(1, box.height); canvas.width = size.w * dpr; canvas.height = size.h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); game.resize?.(size);
  }
  function tick(now) { const dt = Math.min(0.05, (now - last) / 1000) * (calm ? 0.35 : 1); last = now; t += dt; game.draw(ctx, { ...size, t, dt, calm }); frame = requestAnimationFrame(tick); }
  const at = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); game.down?.(at(e), size); });
  canvas.addEventListener('pointermove', (e) => game.move?.(at(e), size, e.buttons > 0));
  for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => game.up?.());
  canvas.addEventListener('keydown', (e) => { if (game.key?.(e.key, size)) e.preventDefault(); });
  const watch = new ResizeObserver(fit); watch.observe(host); fit(); canvas.focus({ preventScroll: true });
  const visible = () => { cancelAnimationFrame(frame); if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', visible); visible();
  return () => { cancelAnimationFrame(frame); watch.disconnect(); document.removeEventListener('visibilitychange', visible); canvas.remove(); };
}
export const between = (a, b) => a + Math.random() * (b - a);
export function sky(ctx, w, h, stops) { const g = ctx.createLinearGradient(0, 0, 0, h); stops.forEach(([at, c]) => g.addColorStop(at, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
export function glow(ctx, x, y, r, inner, outer) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
/** Small buttons under a game. */
export function tools(host, list, pick) {
  const bar = document.createElement('div'); bar.className = 'tools';
  for (const [id, name, pressed] of list) { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: name }); b.dataset.tool = id; if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); b.onclick = () => { if (pressed !== undefined) bar.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', x === b)); pick(id); }; bar.append(b); }
  host.after(bar); return () => bar.remove();
}
