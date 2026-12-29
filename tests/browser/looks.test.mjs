import assert from 'node:assert/strict';
import { check, seed } from './setup.mjs';

/** Text on a plain background that is too faint, measured on the page itself. Gradients and pictures are checked by eye. */
export const faint = () => {
  const parse = (c) => { const m = c.match(/[\d.]+/g)?.map(Number); return !m ? null : c.startsWith('color(srgb') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const l = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('[aria-hidden="true"], :disabled, input, textarea') && el.tagName !== 'svg') continue;
    if (el.tagName === 'svg' ? !el.closest('a, button') : ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    let paper = null, node = el;
    for (; node; node = node.parentElement) { const s = getComputedStyle(node), c = parse(s.backgroundColor); if (s.backgroundImage !== 'none') { paper = null; break; } if (c && c[3] > 0.98) { paper = c; break; } if (c && c[3] > 0) { paper = null; break; } }
    if (!paper) continue;
    const ink = parse(getComputedStyle(el).color), [x, y] = [l(ink), l(paper)].sort((a, b) => b - a), c = (x + 0.05) / (y + 0.05), size = parseFloat(getComputedStyle(el).fontSize), bold = Number(getComputedStyle(el).fontWeight) >= 700;
    if (ink[3] > 0.98 && c < (el.tagName === 'svg' || size >= 24 || (size >= 18.6 && bold) ? 3 : 4.5)) out.push(`${c.toFixed(1)} ${el.tagName} ${(el.textContent.trim() || el.closest('a,button').getAttribute('aria-label') || '').slice(0, 30)}`);
  }
  return out;
};
const PALETTES = ['basic', 'honey', 'ocean', 'rose', 'sage', 'lavender'], SCREENS = ['today', 'quests', 'train', 'money', 'goals', 'reset', 'life', 'profile', 'mind', 'health', 'timer', 'meditate', 'code', 'models'];
for (const palette of PALETTES) check(`theme ${palette}: chosen in Profile, kept after a reload, and readable on every screen by day and night`, async ({ start }) => {
  const p = await start(null, '?demo#profile');
  assert.equal(await p.run(() => document.documentElement.dataset.palette), 'basic');
  await p.click(`[name="palette"][value="${palette}"]`); await p.reload();
  assert.equal(await p.run(() => document.documentElement.dataset.palette), palette); assert.equal(await p.run(() => document.querySelector('[name=palette]:checked').value), palette);
  for (const mode of ['light', 'dark']) {
    await p.tab('profile'); await p.click(`[name="theme"][value="${mode}"]`);
    for (const screen of SCREENS) { await p.tab(screen); await p.run(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0)).slice(0, 40).concat(new Promise((r) => { setTimeout(r, 300); })).slice(-1))); assert.deepEqual(await p.run(faint), [], `${palette} ${mode} ${screen}`); }
  }
});
check('My Life: add, change, delete, undo, turn into a goal, and show a reason only when asked', async ({ start }) => {
  const p = await start(seed(), '#life'), add = async (kind, text) => { await p.click(`[data-do="life"][data-kind="${kind}"]`); await p.fill({ text }); await p.submit(); await p.wait(() => !document.querySelector('#sheet').open); };
  assert.match(await p.text(), /Everything here is optional/); assert.match(await p.text(), /isn't locked with a password/);
  await add('about', '<img src=x onerror=alert(1)> Hi'); await add('reason', 'My little brother'); await add('skill', 'Play the guitar');
  assert.equal(await p.run(() => document.querySelectorAll('#life-me img').length), 0); assert.match(await p.text(), /onerror=alert/);
  assert.equal(await p.run(() => document.querySelector('#reasons').textContent.includes('little brother')), false); await p.click('[data-do="lifeReason"]'); await p.wait(() => document.querySelector('#reasons').textContent.includes('little brother'));
  await p.tab('today'); assert.doesNotMatch(await p.text(), /little brother/); await p.tab('life');
  await p.click('[data-do="lifeGoal"]'); await p.wait(() => document.querySelector('#sheet [name=name]')?.value === 'Play the guitar'); await p.run(() => document.querySelector('#sheet').close());
  await p.click('[data-kind="reason"][data-id]'); await p.click('#sheet [data-remove]'); await p.wait(() => !document.querySelector('[data-kind="reason"][data-id]')); await p.press('Undo'); await p.wait(() => document.querySelector('[data-kind="reason"][data-id]'));
  assert.equal((await p.saved()).life.length, 3);
  await p.click('[data-do="lifeClear"]'); await p.submit(); await p.wait(() => !document.querySelector('[data-do="lifeClear"]')); assert.equal((await p.saved()).life.length, 0);
});
