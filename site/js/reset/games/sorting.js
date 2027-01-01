const KINDS = [['circle', 'Gold circle', '#f7b32b', '<circle cx="50" cy="50" r="40"/>'], ['square', 'Green square', '#7cc4a4', '<rect x="12" y="12" width="76" height="76" rx="16"/>'], ['triangle', 'Coral triangle', '#f08a7c', '<path d="M50 18l36 62H14z" stroke-linejoin="round" stroke-width="12"/>'], ['drop', 'Blue drop', '#86a8ee', '<path d="M50 8c22 28 32 40 32 54a32 32 0 0 1-64 0C18 48 28 36 50 8z"/>']];
const shape = ([, name, color, body], attrs = '') => `<svg viewBox="0 0 100 100" ${attrs} style="fill:${color};stroke:${color}">${body}</svg>`;

/** Made of ordinary buttons, so it works with a finger, a mouse, a keyboard and a screen reader. A wrong jar only makes the shape sway. */
export function sorting(host, { fx }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, jars = new Map(KINDS.map((k) => [k[0], 0]));
  let kind = null, touched = 0;
  host.innerHTML = `<div class="sorting"><p class="${calm ? 'told' : 'sr'}" role="status"></p><div class="shape-space"><button type="button" class="shape"></button></div><div class="jars">${KINDS.map((k) => `<button type="button" class="jar" data-jar="${k[0]}" aria-label="Jar for ${k[1].toLowerCase()}s">${shape(k, 'aria-hidden="true" class="outline"')}<span class="inside"></span></button>`).join('')}</div></div>`;
  const piece = host.querySelector('.shape'), say = host.querySelector('[role=status]');
  function next() { const other = KINDS.filter((k) => k !== kind); kind = other[Math.floor(Math.random() * other.length)]; piece.innerHTML = shape(kind, 'aria-hidden="true"'); piece.setAttribute('aria-label', kind[1]); piece.dataset.kind = kind[0]; piece.style.translate = ''; say.textContent = `${kind[1]}. Choose its jar.`; if (!calm) piece.animate([{ opacity: 0, transform: 'translateY(-26px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); }
  function drop(id) {
    if (id !== kind[0]) { fx.play('sway'); piece.style.translate = ''; say.textContent = `Not that jar. ${kind[1]}.`; if (!calm) piece.animate([0, -9, 9, -5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 600, easing: 'ease-in-out' }); return; }
    const jar = host.querySelector(`[data-jar="${id}"] .inside`), count = jars.get(id) + 1;
    // A full jar empties itself quietly. There is no number to reach.
    if (count > 9) { jar.innerHTML = ''; jars.set(id, 1); } else jars.set(id, count);
    jar.insertAdjacentHTML('beforeend', shape(kind)); fx.play('jar'); host.dataset.touched = ++touched; next();
  }
  host.querySelector('.jars').addEventListener('click', (e) => { const j = e.target.closest('[data-jar]'); if (j) drop(j.dataset.jar); });
  let from = null;
  piece.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; piece.setPointerCapture(e.pointerId); });
  piece.addEventListener('pointermove', (e) => { if (from) piece.style.translate = `${e.clientX - from.x}px ${e.clientY - from.y}px`; });
  piece.addEventListener('pointerup', (e) => { if (!from) return; from = null; piece.style.pointerEvents = 'none'; const jar = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-jar]'); piece.style.pointerEvents = ''; if (jar) drop(jar.dataset.jar); else piece.style.translate = ''; });
  piece.addEventListener('pointercancel', () => { from = null; piece.style.translate = ''; });
  next();
  return () => { host.innerHTML = ''; };
}
