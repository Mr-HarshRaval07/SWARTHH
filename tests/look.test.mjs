import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTES, emptyState, sanitize } from '../site/js/storage/schema.js';

const css = readFileSync(new URL('../site/style.css', import.meta.url), 'utf8');
/** Reads the real tokens from the stylesheet, in the order the browser applies them. */
const block = (selector) => { const at = css.indexOf(`${selector} {`); assert.ok(at >= 0, selector); return Object.fromEntries([...css.slice(at, css.indexOf('}', at)).matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]])); };
const tokens = (palette, night) => ({ ...block(':root'), ...(night ? block('[data-theme="dark"]') : {}), ...(palette === 'basic' ? {} : { ...block(`[data-palette="${palette}"]`), ...(night ? block(`[data-palette="${palette}"][data-theme="dark"]`) : {}) }) });
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('themes: exactly the six promised looks, and Basic is where everyone starts', () => {
  assert.deepEqual(Object.values(PALETTES), ['Basic', 'Honey & Cream', 'Ocean Blue', 'Rose & Terracotta', 'Sage Garden', 'Lavender']);
  assert.equal(emptyState('2026-12-30').settings.palette, 'basic');
  assert.equal(sanitize({ settings: { palette: 'neon' } }, '2026-12-30').settings.palette, 'basic');
});
test('themes: text is readable in all twelve versions (WCAG AA), and controls stand out', () => {
  const problems = [];
  for (const palette of Object.keys(PALETTES)) for (const night of [false, true]) {
    const t = tokens(palette, night), need = (ink, paper, least) => { const c = contrast(t[ink], t[paper]); if (c < least) problems.push(`${palette} ${night ? 'night' : 'day'}: ${ink} on ${paper} is ${c.toFixed(2)}, needs ${least}`); };
    for (const paper of ['bg', 'bg2', 'surface']) { for (const ink of ['ink', 'muted', 'eyebrow', 'over', 'due', 'kept']) need(ink, paper, 4.5); need('ring', paper, 3); }
    for (const paper of ['next1', 'next2']) { need('ink', paper, 4.5); need('eyebrow', paper, 4.5); }
    need('on-accent', 'accent', 4.5); need('on-accent', 'accent2', 4.5); need('nav-ink', 'nav', 4.5); need('nav-muted', 'nav', 4.5); need('nav-ink', 'hero', 4.5); need('accent2', 'hero', 3); need('edge', 'surface', 3); need('logo', 'surface', 3);
    for (const tint of ['strength', 'mind', 'calm', 'wealth', 'habit', 'surprise']) need(tint, 'surface', 3);
  }
  assert.deepEqual(problems, []);
});
