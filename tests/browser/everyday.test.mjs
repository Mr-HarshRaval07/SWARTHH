import assert from 'node:assert/strict';
import { sleep } from './driver.mjs';
import { addDays, check, habit, seed, today } from './setup.mjs';

const add = (p, text) => p.run((t) => { const i = document.querySelector('#todo-new'); i.focus(); i.value = t; i.form.requestSubmit(); }, text);
const toast = (p, pattern) => p.wait((s) => new RegExp(s).test(document.querySelector('#toast').innerText), pattern), todos = async (p) => (await p.saved()).todos;
check('timer: Start opens it in view, hiding leaves a bar on every screen, and it survives a reload', async ({ start }) => {
  const p = await start(seed({ quests: [habit('r', 'Read', { type: 'reading', target: 10 })] })); await p.click('#mind [data-do="timerStart"], [data-q="r"] [data-do="timerStart"]');
  await p.wait(() => document.querySelector('#clock').open); const box = await p.run(() => { const b = document.querySelector('#clock [data-quest-clock]').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; }); assert.ok(box[0] > 0 && box[1] < box[2], String(box));
  await p.press('Pause'); await p.wait(() => JSON.parse(localStorage.kept).timer.startedAt === null && /Resume/.test(document.querySelector('#clock').innerText)); await p.press('Resume'); await p.press('Hide');
  for (const s of ['money', 'reset', 'profile', 'today']) { await p.tab(s); await p.wait(() => /Read[\s\S]*9:[0-5]\d/.test(document.querySelector('#ticking')?.innerText ?? '')); }
  await p.run(() => scrollTo(0, 1500)); await sleep(100); assert.ok(await p.run(() => { const b = document.querySelector('#ticking').getBoundingClientRect(); return b.top >= 0 && b.bottom < innerHeight; }), 'the bar stays in view');
  await p.reload(); await p.click('[data-do="timerShow"]'); await p.press('Cancel'); await p.wait(() => !document.querySelector('#clock').open && !document.querySelector('#ticking')); assert.equal((await p.saved()).timer, null);
});
check('a tick says what it earned, Undo takes it back, and asking first is a choice', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Make the bed')] })); await p.click('[data-k="ta"]'); await toast(p, 'Done: Make the bed\\. \\+10 XP'); await p.press('Undo');
  await p.wait(() => !Object.keys(JSON.parse(localStorage.kept).completions.a).length); assert.equal((await p.saved()).ledger.reduce((t, e) => t + e.xp, 0), 0);
  await p.tab('profile'); await p.click('[data-setting="askTick"]'); await p.tab('today'); await p.click('[data-k="ta"]'); await p.wait(() => /Is it done/.test(document.querySelector('#sheet').innerText)); assert.deepEqual((await p.saved()).completions.a ?? {}, {});
  await p.press('Yes, done'); await toast(p, 'Done: Make the bed');
});
check('to-do list: add, tick, undo, plan ahead, carry over, edit and clear', async ({ start }) => {
  const ago = addDays(today(), -1), p = await start(seed({ todos: [{ id: 'o1', text: 'Old one', day: ago, done: null }, { id: 'o2', text: 'Old two', day: ago, done: null }, { id: 'f', text: 'Was done', day: ago, done: ago }] }));
  await add(p, 'Deep clean <b>my</b> room'); await p.wait(() => document.querySelectorAll('.todos .todo').length === 1); assert.match(await p.run(() => document.querySelector('.todos').innerText), /<b>my<\/b>/); assert.equal(await p.run(() => document.activeElement.id + document.querySelector('#todo-new').value), 'todo-new');
  await p.click('.todos [data-do="todoTick"]'); await p.wait(() => /1 done today/.test(document.querySelector('#todo').innerText)); await p.press('Undo'); await p.wait(() => !/done today/.test(document.querySelector('#todo').innerText));
  await p.run((d) => { document.querySelector('#todo-day').value = d; }, addDays(today(), 2)); await add(p, 'Later'); await p.wait(() => /Coming up \(1\)/.test(document.querySelector('#todo').innerText));
  await p.press('Move all 2 to today'); await p.wait(() => !document.querySelector('#todo-left')); assert.equal((await todos(p)).filter((t) => t.day === today()).length, 3);
  await p.click('[data-k="teo1"]'); await p.fill({ text: 'New one' }); await p.submit(); await p.wait(() => /New one/.test(document.querySelector('#todo').innerText)); await p.click('[data-do="todoClear"]'); await p.wait(() => !document.querySelector('#todo-before')); assert.equal((await todos(p)).length, 4);
  assert.equal((await p.saved()).ledger.length, 0);
});
check('game sound: asked once, remembered, heard in every game, and the sand stops with the finger', async ({ start }) => {
  const p = await start(seed(), '#reset'); await p.click('[data-do="resetOpen"][data-id="wrap"]'); await p.wait(() => document.querySelector('.sound-ask')); await p.press('Yes'); await p.wait(() => JSON.parse(localStorage.kept).settings.gameSound === true && !document.querySelector('.sound-ask'));
  const tap = (x = 0.5, y = 0.5, extra = '') => p.run((a, b, more) => { const c = document.querySelector('.play-space canvas'), r = c.getBoundingClientRect(), at = (type, dx, buttons) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: r.left + r.width * a + dx, clientY: r.top + r.height * b, buttons })); c.setPointerCapture = () => {}; at('pointerdown', 0, 1); if (more) for (let i = 1; i < 12; i++) at('pointermove', i * 9, 1); at('pointerup', 0, 0); }, x, y, extra);
  const heard = () => p.run(() => document.querySelector('.play-space')?.dataset.heard ?? ''), leave = async () => { await p.press('Stop'); await p.press('Take more time'); await p.wait(() => !document.querySelector('#stage').open); };
  await p.click('.play-space canvas'); await p.call('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space' }); await p.wait(() => document.querySelector('.play-space').dataset.heard === 'wrap'); await leave();
  const want = { chimes: 'chime', zen: 'sand', rain: 'drip', waves: 'light', tree: 'bird' };
  for (const [id, sound] of Object.entries(want)) { await p.click(`[data-do="resetOpen"][data-id="${id}"]`); await p.wait(() => document.querySelector('.play-space canvas')); assert.equal(await p.run(() => document.querySelector('[data-stage-sound]').getAttribute('aria-pressed') + !!document.querySelector('.sound-ask')), 'truefalse'); await tap(0.3, 0.3, id === 'zen' ? 'drag' : ''); assert.equal(await heard(), sound, id); await leave(); }
  await p.click('[data-do="resetOpen"][data-id="sorting"]'); await p.wait(() => document.querySelector('.shape')); await p.run(() => document.querySelector(`[data-jar="${document.querySelector('.shape').dataset.kind}"]`).click()); assert.equal(await heard(), 'jar');
  await p.click('[data-stage-sound]'); await p.wait(() => JSON.parse(localStorage.kept).settings.gameSound === false); await p.run(() => { delete document.querySelector('.play-space').dataset.heard; document.querySelector(`[data-jar="${document.querySelector('.shape').dataset.kind}"]`).click(); }); assert.equal(await heard(), ''); await leave();
});
check('game sounds are really audible, never distort, and the brush fades when the movement ends', async ({ start }) => {
  const p = await start(seed()); const out = await p.run(async () => {
    const { EFFECTS, blocks, createFx } = await import('./js/audio/effects.js'), levels = {};
    for (const [name, play] of Object.entries(EFFECTS)) { const ctx = new OfflineAudioContext(1, 32000 * 4.2, 32000); play(blocks(ctx, ctx.destination), 0.01, name === 'chime' ? 3 : 0.5); levels[name] = (await ctx.startRendering()).getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0); }
    const fx = createFx({ volume: () => 100 }); fx.set(true); let during = 0; for (const end = Date.now() + 8000; Date.now() < end && during < 0.05;) { fx.brush('sand', 20); await new Promise((r) => setTimeout(r, 25)); during = fx.brushLevel; } await new Promise((r) => setTimeout(r, 700)); const after = fx.brushLevel; fx.stop(); return { levels, during, after };
  });
  for (const [name, peak] of Object.entries(out.levels)) assert.ok(peak > 0.02 && peak < 1, `${name} ${peak}`); assert.ok(out.during > 0.05, `while drawing ${out.during}`); assert.ok(out.after < 0.005, `after ${out.after}`);
});
check('Let It Go: words are never stored, and words of danger bring help', async ({ start }) => {
  const p = await start(seed(), '#reset'); await p.click('[data-do="resetOpen"][data-id="letgo"]'); const write = (t, send) => p.run((v, go) => { const f = document.querySelector('.letgo'), i = f.querySelector('input'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); if (go) f.requestSubmit(); }, t, send);
  await write('The zebra exam', true); await p.wait(() => /on its way/.test(document.querySelector('.letgo').innerText)); await write('I want to end it all', false); await p.wait(() => !document.querySelector('.letgo [data-urgent]').hidden); assert.ok(await p.run(() => !!document.querySelector('.letgo a[href="tel:14416"]')));
  await p.press('Stop'); await p.wait(() => document.querySelector('[data-go="reset"]')); assert.doesNotMatch(await p.run(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage, seeded: '' })), /zebra|end it all/);
});
check('Make my day better: one thing at a time, asks afterwards, offers help, stores no feeling', async ({ start }) => {
  const p = await start(seed()), before = await p.saved(), words = () => p.run(() => document.querySelector('#stage').innerText); await p.click('[data-do="better"]'); await p.press('Stressed'); await p.wait(() => /Paced breathing/.test(document.querySelector('#stage').innerText));
  await p.press('Start'); await p.wait(() => document.querySelector('#stage .breath') && document.querySelector('[data-pause]')); await p.press('Stop'); await p.wait(() => /a little better/.test(document.querySelector('#stage').innerText)); await p.press('Not really'); await p.wait(() => /Bubble Wrap/.test(document.querySelector('#stage').innerText));
  await p.press('Start'); await p.wait(() => document.querySelector('.play-space canvas')); await p.press('Stop'); await p.wait(() => /a little better/.test(document.querySelector('#stage').innerText)); await p.press('I feel worse'); await p.wait(() => document.querySelector('#stage .alert a[href="tel:112"]')); await p.press('Close'); await p.wait(() => !document.querySelector('#stage').open);
  for (const feeling of ['Sad', 'Overthinking', 'Tired', 'Lonely', 'I just want a lift']) { await p.click('[data-do="better"]'); await p.press(feeling); await p.wait(() => document.querySelector('#stage [data-go]')); assert.ok((await words()).length > 60, feeling); await p.press('Close'); await p.wait(() => !document.querySelector('#stage').open); }
  const after = await p.saved(); after.reset.played = before.reset.played; assert.deepEqual(after, before);
});
check('reminders: a due quest says so on screen, and one daily reminder can go to the calendar', async ({ start }) => {
  const CLOCK = 'delete window.showSaveFilePicker; const real = Date.now.bind(Date), RD = Date; const mid = new RD(); mid.setHours(11, 59, 50, 0); const ahead = mid - real(); Date = class extends RD { constructor(...a) { super(...(a.length ? a : [real() + ahead])); } static now() { return real() + ahead; } }; window.files = []; const make = URL.createObjectURL; URL.createObjectURL = (b) => { b.text().then((t) => window.files.push(t)); return make.call(URL, b); };';
  const p = await start(seed({ quests: [habit('a', 'Stretch', { reminder: '12:00' })] }), '#money', { before: CLOCK }); await toast(p, "It's time for Stretch");
  await p.tab('quests'); await p.press('One reminder a day'); await p.fill({ time: '18:30' }); await p.submit(); await p.wait(() => window.files.length); const file = await p.run(() => window.files[0]); assert.match(file, /T183000/); assert.match(file, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA,SU/); assert.match(file, /BEGIN:VALARM/);
});
