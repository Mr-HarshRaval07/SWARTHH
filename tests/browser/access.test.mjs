import assert from 'node:assert/strict';
import { check, habit, seed, today } from './setup.mjs';

const CLOCK = 'const real = Date.now.bind(Date), RealDate = Date; let ahead = Number(sessionStorage.ahead ?? 0); window.skip = (ms) => { ahead += ms; sessionStorage.ahead = ahead; }; Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [real() + ahead])); } static now() { return real() + ahead; } };';
const at = (p) => p.run(() => { const a = document.activeElement; return `${a.tagName} ${a.name ?? ''} ${a.value ?? ''} ${a.dataset.do ?? ''} ${a.getAttribute('href') ?? ''}`.replace(/\s+/g, ' ').trim(); });
const real = async (p, key, code) => { for (const type of ['keyDown', 'keyUp']) await p.call('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code }); };
const settled = (p) => p.run(() => new Promise((r) => { setTimeout(r, 150); }));

check('keyboard: arrows move through a setting and the focus stays in it', async ({ start }) => {
  const p = await start(seed({ settings: { theme: 'light' } }), '#profile'); await p.run(() => document.querySelector('[name="theme"][value="light"]').focus());
  await real(p, 'ArrowRight', 39); await p.wait(() => JSON.parse(localStorage.kept).settings.theme === 'dark'); await settled(p); assert.match(await at(p), /^INPUT theme dark/);
  await p.tab('meditate'); await p.run(() => document.querySelector('[name="calm-kind"][value="calm"]').focus()); await real(p, 'ArrowRight', 39); await settled(p); assert.match(await at(p), /^INPUT calm-kind stress/);
});
check('keyboard: a saved form returns to its button, and a new screen starts at its title', async ({ start }) => {
  const p = await start(seed(), '#life'); await p.click('[data-k="life-memory"]'); await p.fill({ text: 'The sea' }); await p.submit(); await p.wait(() => !document.querySelector('#sheet').open && JSON.parse(localStorage.kept).life.length === 1); await p.wait(() => document.activeElement.dataset.k === 'life-memory');
  await p.run(() => document.querySelector('#tabs a[href="#money"]').click()); await p.wait(() => document.activeElement.tagName === 'H1' && /Money/.test(document.activeElement.textContent));
});
check('dialogs: a title typed by the user is shown as plain text', async ({ start }) => {
  const p = await start(seed({ session: { id: 's', kind: 'study', title: '<img src=x><b>Read</b>', steps: [], goalId: null, calm: null, startedAt: Date.now() - 600_000, elapsed: 0 } }), '#timer');
  await p.click('[data-do="sessionFinish"]'); await p.wait(() => document.querySelector('#sheet').open); assert.deepEqual(await p.run(() => [document.querySelector('#sheet h2').textContent, document.querySelectorAll('#sheet img, #sheet b').length]), ['<img src=x><b>Read</b>', 0]);
});
check('first visit: the dialog and every question have a name', async ({ start }) => {
  const first = await start(null); await first.click('[data-do="intro"]'); assert.match(await first.run(() => document.getElementById(document.querySelector('#sheet').getAttribute('aria-labelledby')).textContent), /call you/); assert.equal(await first.run(() => [...document.querySelectorAll('#sheet [data-step]')].every((s) => s.getAttribute('role') === 'group' && document.getElementById(s.getAttribute('aria-labelledby')))), true);
});
check('a timer that ends during a game is seen there, and a wrong jar is explained', async ({ start }) => {
  const p = await start(seed({ quests: [habit('r', 'Read', { type: 'reading', target: 1 })], timer: { questId: 'r', startedAt: Date.now(), elapsed: 0 } }), '#reset', { before: CLOCK });
  await p.click('[data-do="resetOpen"][data-id="sorting"]'); await p.wait(() => document.querySelector('.shape')); await p.run(() => document.querySelector(`[data-jar]:not([data-jar="${document.querySelector('.shape').dataset.kind}"])`).click()); assert.match(await p.run(() => document.querySelector('.sorting [role=status]').textContent), /Not that jar/); await p.run(() => window.skip(61_000));
  await p.wait(() => /time's up/.test(document.querySelector('#stage #toast')?.textContent ?? '')); await p.run(() => document.querySelector('#stage [data-close]').click()); await p.wait(() => document.querySelector('#toast').parentElement === document.body);
});
check('deleting health details also clears them from an open workout', async ({ start }) => {
  const s = JSON.parse(seed({ profile: { goal: 'active', experience: 'beginner', place: 'home', equipment: [], daysPerWeek: 3, injuries: ['knee'], age: 25, height: 170, weight: 70, caution: false } }));
  const p = await start(JSON.stringify(s), '#train'); await p.click('[data-do="startWorkout"]'); await p.wait(() => JSON.parse(localStorage.kept).workout);
  await p.run(() => { const k = JSON.parse(localStorage.kept); k.workout.swaps = [{ out: k.workout.plan[0].exerciseId, in: null, joints: ['knee'] }]; localStorage.kept = JSON.stringify(k); }); await p.reload(); assert.match(await p.text(), /removed \(/);
  await p.tab('health'); await p.click('[data-do="dropHealth"]'); await p.press('Delete details'); await p.wait(() => JSON.parse(localStorage.kept).profile.weight === null); const now = await p.saved(); assert.doesNotMatch(JSON.stringify([now.workout, now.profile]), /knee/); assert.equal(today().length, 10);
});
