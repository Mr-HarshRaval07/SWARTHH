import assert from 'node:assert/strict';
import { sleep } from './driver.mjs';
import { check, expense, habit, seed, today } from './setup.mjs';

const GAMES = ['bubbles', 'firefly', 'zen', 'sorting', 'tree'], SCREENS = ['today', 'quests', 'train', 'money', 'goals', 'reset', 'profile', 'mind', 'health', 'models'];
const person = { name: 'Harsh', focus: 'mind', minutes: 60, style: 'gentle', asked: true };
async function tapGame(p) {
  const at = await p.wait(() => { const r = document.querySelector('.play-space canvas')?.getBoundingClientRect(); return r?.width > 50 && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  for (const [type, dx, buttons] of [['mousePressed', 0, 1], ['mouseMoved', 30, 1], ['mouseMoved', 60, 1], ['mouseReleased', 60, 0]]) await p.call('Input.dispatchMouseEvent', { type, x: at.x + dx, y: at.y, button: 'left', buttons, clickCount: 1 });
  for (const key of [' ', 'ArrowLeft']) await p.run((k) => { const c = document.querySelector('.play-space canvas'); c.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }, key);
}
async function playOne(p, id) {
  await p.click(`[data-do="resetOpen"][data-id="${id}"]`); await p.wait(() => document.querySelector('#stage').open);
  if (id === 'sorting') await p.run(() => document.querySelector(`[data-jar="${document.querySelector('.shape').dataset.kind}"]`).click());
  else if (id === 'tree') await p.click('[data-tool="water"]');
  else await tapGame(p);
  if (id !== 'firefly') await p.wait(() => Number(document.querySelector('.play-space').dataset.touched) > 0);
}
/** Contrast of two rgb() colours. */
const contrast = (a, b) => { const l = (c) => { const [r, g, z] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * z; }; const [x, y] = [l(a), l(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

check('first visit: a short welcome, four optional questions, then Today greets by name', async ({ start }) => {
  const p = await start(); assert.match(await p.text(), /Be selfish enough/);
  await p.click('[data-do="person"]'); await p.fill({ name: 'Harsh', focus: 'mind', minutes: '60' }); await p.submit();
  await p.wait(() => /, Harsh/.test(document.querySelector('h1')?.innerText)); const s = await p.saved(); assert.deepEqual([s.person.name, s.person.focus, s.person.minutes, s.person.asked], ['Harsh', 'mind', 60, true]);
  await p.reload(); assert.match(await p.text(), /Harsh/);
});
check('the day and night switch works, stays after a reload, and keeps the focus ring visible in both', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch')], person })), theme = () => p.run(() => document.documentElement.dataset.theme);
  const ring = () => p.run(() => { const s = getComputedStyle(document.documentElement), probe = document.createElement('i'); document.body.append(probe); const read = (v) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; }; const out = ['--ring', '--bg', '--bg2', '--surface', '--ink', '--muted', '--over', '--kept', '--due', '--eyebrow', '--accent', '--next2'].map(read); probe.remove(); return s && out; });
  const good = async (name) => { const [focus, bg, bg2, surface, ink, muted, over, kept, due, eyebrow, , next2] = await ring(); for (const back of [bg, bg2, surface]) { assert.ok(contrast(focus, back) >= 3, `${name} ring`); for (const [n, c] of Object.entries({ ink, muted, over, kept, due })) assert.ok(contrast(c, back) >= 4.5, `${name} ${n} on ${back}: ${contrast(c, back).toFixed(2)}`); } assert.ok(contrast(eyebrow, next2) >= 4.5, `${name} eyebrow`); };
  const first = await theme(); await good(first); await p.click('[data-do="theme"]'); const other = await theme(); assert.notEqual(other, first); await good(other);
  await p.reload(); assert.equal(await theme(), other); assert.equal((await p.saved()).settings.theme, other);
});
check('no screen scrolls sideways or logs an error, on a small phone, a phone and a desktop, day and night', async ({ start }) => {
  for (const [width, dark] of [[320, false], [390, true], [1280, false], [1280, true]]) {
    const p = await start(null, '?demo', { width, dark });
    for (const s of SCREENS) { await p.tab(s); await sleep(60); assert.ok(await p.run(() => document.documentElement.scrollWidth <= innerWidth), `${s} at ${width}`); assert.equal(await p.run(() => document.querySelectorAll('#main h1').length), 1, `one heading on ${s}`); }
    await p.close();
  }
});
check('MIND: explains itself, takes an answer, can be undone, and remembers a better time', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch')], person })); assert.match(await p.text(), /Your next best step/);
  await p.run(() => { document.querySelector('#mind details').open = true; }); assert.match(await p.text(), /Based on/);
  await p.click('[data-do="mindLater"]'); await p.wait(() => /Nothing needs you/.test(document.body.innerText)); await p.press('Undo'); await p.wait(() => /Your next best step/.test(document.body.innerText));
  await p.click('[data-do="mindTime"]'); await p.fill({ time: '18:15' }); await p.submit(); await p.wait(() => /18:15/.test(document.querySelector('#mind').innerText)); assert.equal((await p.saved()).mind.times['habit:a'], '18:15');
});
check('goals: make one, finish a stage, and MIND suggests the next', async ({ start }) => {
  const p = await start(seed({ person }), '#goals'); await p.click('[data-do="goal"]'); await p.fill({ name: 'Pass DBMS', stages: 'Read notes\nSolve papers' }); await p.submit();
  await p.wait(() => /Pass DBMS/.test(document.querySelector('#main').innerText)); await p.click('[data-do="stage"]'); await p.wait(() => /1 of 2 stages/.test(document.body.innerText));
  await p.tab('today'); assert.match(await p.text(), /Solve papers/); await p.reload(); assert.equal((await p.saved()).goals[0].stages[0].done, today());
});
check('health: an adult gets a careful range, a teenager only a number, and details can be deleted', async ({ start }) => {
  const profile = (age) => ({ age, height: 172, weight: 53.8, daysPerWeek: 3, goal: 'active', experience: 'beginner', place: 'home', injuries: ['knee'], equipment: [] });
  const teen = await start(seed({ person, profile: profile(16) }), '#health'); assert.match(await teen.text(), /18\.2/); assert.doesNotMatch(await teen.text(), /usual adult range is/); await teen.close();
});
check('health: details can be deleted, and Undo brings them back', async ({ start }) => {
  const p = await start(seed({ person, profile: { age: 30, height: 172, weight: 53.8, daysPerWeek: 3, goal: 'active', experience: 'beginner', place: 'home', injuries: ['knee'], equipment: [] } }), '#health'); assert.match(await p.text(), /Below the usual adult range/);
  await p.click('[data-do="dropHealth"]'); await p.press('Delete details'); await p.wait(() => JSON.parse(localStorage.kept).profile.weight === null); assert.deepEqual((await p.saved()).profile.injuries, []);
  await p.press('Undo'); await p.wait(() => JSON.parse(localStorage.kept).profile.weight === 53.8);
});
check('RESET: all five games answer to touch, close cleanly and give no points', async ({ start }) => {
  const p = await start(seed({ person }), '#reset'), before = await p.saved();
  for (const id of GAMES) { await playOne(p, id); await p.press('Stop'); await p.wait(() => /How do you feel now/.test(document.querySelector('#stage').innerText)); await p.press('Take more time'); await p.wait(() => !document.querySelector('#stage').open); }
  const after = await p.saved(); assert.deepEqual(after.ledger, before.ledger); assert.deepEqual(after.reset, before.reset);
});
check('RESET: an exercise can be paused, skipped and stopped', async ({ start }) => {
  const p = await start(seed({ person }), '#reset'), step = () => p.run(() => document.querySelector('#stage .step').innerText);
  await p.click('[data-do="resetOpen"][data-id="grounding"]'); const one = await p.wait(() => document.querySelector('#stage .step')?.innerText); await p.click('[data-skip]'); assert.notEqual(await step(), one);
  await p.click('[data-pause]'); const left = () => p.run(() => document.querySelector('[data-left]').innerText); await sleep(400); const paused = await left(); await sleep(1300); assert.equal(await left(), paused);
  await p.press('Stop'); await p.wait(() => /How do you feel now/.test(document.querySelector('#stage').innerText)); await p.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await p.wait(() => !document.querySelector('#stage').open);
});
check('RESET: moods and writing are not stored unless asked, danger shows help, the kit is kept', async ({ start }) => {
  const p = await start(seed({ person }), '#reset');
  await p.click('[data-do="resetMood"][data-id="sad"]'); await p.click('[data-do="resetWrite"][data-id="out"]'); await p.wait(() => document.querySelector('#stage').open);
  const type = (t) => p.run((x) => { const a = document.querySelector('#stage textarea'); a.value = x; a.dispatchEvent(new Event('input', { bubbles: true })); }, t), urgent = () => p.run(() => !document.querySelector('#urgent').hidden);
  await type('secretword bad day'); assert.equal(await urgent(), false); await type('secretword I want to die'); assert.equal(await urgent(), true); assert.match(await p.run(() => document.querySelector('#urgent').innerText), /112[\s\S]*14416/);
  await p.click('[data-letgo]'); await p.press('Take more time'); const all = await p.run(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })); assert.doesNotMatch(all, /secretword|"sad"/);
  await p.click('[data-do="resetWrite"][data-id="out"]'); await p.wait(() => document.querySelector('#stage textarea')); await type('keep this'); await p.click('[data-keepnote]'); await p.press('Take more time'); assert.match((await p.saved()).reset.notes[0].text, /keep this/);
  await p.click('[data-do="keep"][data-id="breathing"]'); await p.reload(); assert.deepEqual((await p.saved()).reset.kit, ['breathing']); assert.match(await p.run(() => document.querySelector('#kit').innerText), /Paced breathing/);
});
check('models train in the background, and the developer page shows their scores', async ({ start }) => {
  const p = await start(null, '?demo#models'); await p.wait(() => /Log loss/.test(document.body.innerText)); const text = await p.text(); assert.match(text, /invented demo data/); assert.match(text, /MAE/); assert.doesNotMatch(text, /Training failed/);
  await p.click('[data-do="retrain"]'); await p.wait(() => !document.querySelector('[data-do="retrain"]').disabled);
});
check('the offline day: add, play, refresh and come back without losing or doubling anything', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch')], person, expenses: [expense('old', 5000, 'Tea')] }));
  await p.run(() => navigator.serviceWorker.ready.then(() => true)); await p.reload(); await p.wait(() => !!navigator.serviceWorker.controller);
  const offline = (v) => p.call('Network.emulateNetworkConditions', { offline: v, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); p.expected = /ERR_INTERNET_DISCONNECTED/;
  await offline(true); await p.wait(() => /You're offline/.test(document.body.innerText));
  await p.tab('money'); await p.click('[data-do="expense"]'); await p.fill({ amount: '120', note: 'Offline lunch' }); await p.submit(); await p.wait(() => /Offline lunch/.test(document.querySelector('#main').innerText));
  await p.tab('today'); await p.click('[data-do="tick"][data-id="a"]');
  await p.tab('reset'); for (const id of GAMES) { await playOne(p, id); await p.press('Stop'); await p.wait(() => document.querySelector('[data-go="reset"]')); await p.press('Take more time'); }
  await p.reload(); await p.tab('money'); assert.match(await p.text(), /Offline lunch/); await p.tab('health'); await p.tab('goals');
  await offline(false); await p.wait(() => !/You're offline/.test(document.body.innerText)); await p.reload();
  const s = await p.saved(); assert.equal(s.expenses.filter((e) => e.note === 'Offline lunch').length, 1); assert.equal(s.expenses.length, 2); assert.equal(s.completions.a[today()].done, true); assert.equal(s.ledger.filter((l) => l.source === 'habit').length, 1);
});
check('units and date order: pounds are shown and typed, kilograms are stored', async ({ start }) => {
  const p = await start(seed({ person, profile: { age: 30, height: 172, weight: 68, daysPerWeek: 3, goal: 'active', experience: 'beginner', place: 'home', injuries: [], equipment: [] } }), '#profile'); assert.match(await p.text(), /68 kg/);
  await p.click('[data-setting="units"] input[value="imperial"]'); await p.wait(() => /149\.9 lb/.test(document.body.innerText)); await p.click('[data-setting="dates"] input[value="month"]');
  await p.click('[data-do="profile"]'); await p.fill({ age: '31' }); await p.submit(); await p.wait(() => JSON.parse(localStorage.kept).profile.age === 31); assert.equal((await p.saved()).profile.weight, 68, 'untouched weight keeps its exact value');
  await p.click('[data-do="profile"]'); await p.fill({ weight: '160' }); await p.submit(); await p.wait(() => JSON.parse(localStorage.kept).profile.weight !== 68); assert.equal((await p.saved()).profile.weight, 72.575); assert.match(await p.text(), /160 lb/);
  await p.tab('today'); assert.match(await p.text(), new RegExp(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })));
});
