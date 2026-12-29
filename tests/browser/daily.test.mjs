import assert from 'node:assert/strict';
import { addDays, check, expense, habit, seed, today } from './setup.mjs';

const day = today(), yesterday = addDays(day, -1), EVIL = '<img src=x onerror="window.hacked=1">';
check('B6: a first visit is an empty account with a way into the demo', async ({ start }) => {
  const page = await start(), s = await page.saved(), text = await page.text();
  assert.equal(s.demo, false); assert.equal(s.quests.length + s.expenses.length + s.workoutLogs.length, 0);
  assert.match(text, /See a demo/); await page.press('Skip and look around'); assert.match(await page.text(), /Add starter quests/);
  await page.press('Add starter quests'); assert.equal((await page.saved()).quests.length, 4);
});
check('B6: the demo never touches personal data, going in, using it and leaving', async ({ start }) => {
  const page = await start(seed({ expenses: [expense('mine', 700, 'Mine')], quests: [habit('h1', 'Mine too')] }), '#profile');
  const before = await page.run(() => JSON.stringify(localStorage));
  await page.press('See a demo');
  await page.wait(() => location.search === '?demo' && document.querySelector('.demo'));
  await page.tab('money'); await page.press('Add expense'); await page.fill({ amount: '77', note: 'Demo coffee' }); await page.submit();
  await page.tab('today'); await page.click('[data-do=tick]');
  assert.match(await page.run(() => sessionStorage.getItem('swarthh-demo')), /Demo coffee/);
  assert.equal(await page.run(() => JSON.stringify(localStorage)), before);
  await page.press('Leave demo');
  await page.wait(() => location.search === '' && document.querySelector('#main')?.children.length);
  assert.equal(await page.run(() => document.querySelector('.demo')), null);
  const s = await page.saved(); assert.deepEqual([s.expenses.map((e) => e.id), s.quests.map((q) => q.id)], [['mine'], ['h1']]);
});
check('B6: starting fresh asks first and keeps a safety copy', async ({ start }) => {
  const page = await start(seed({ expenses: [expense('mine', 700, 'Mine')] }), '#profile');
  await page.press('Start fresh'); assert.equal((await page.saved()).expenses.length, 1);
  await page.press('Cancel'); assert.equal((await page.saved()).expenses.length, 1);
  await page.click('main [data-do=wipe]'); await page.click('dialog[open] .btn.wide');
  await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses.length === 0);
  await page.tab('profile'); assert.match(await page.text(), /Before starting fresh/);
});
check('B9: a quest archived and restored on the same day keeps its weekdays', async ({ start }) => {
  const page = await start(seed(), '#quests');
  await page.press('New quest'); await page.fill({ name: 'Swim', days: [2, 4] }); await page.submit();
  await page.wait(() => document.querySelector('.habit')); await page.click('.habit [data-do=quest]'); await page.press('Archive quest');
  await page.run(() => { document.querySelector('#archived').open = true; }); await page.click('[data-do=restoreQuest]');
  assert.match(await page.run(() => document.querySelector('.habit').innerText), /Tue, Thu/);
});
check('B10: the habit reward limit is explained and counts down; XP follows it', async ({ start }) => {
  const page = await start(seed({ quests: ['a', 'b', 'c', 'd'].map((x) => habit(x, `Habit ${x}`)) }));
  const note = () => page.run(() => document.querySelector('#rewards').innerText);
  assert.match(await note(), /0 of 3 earned, 3 left/);
  for (const x of ['a', 'b', 'c', 'd']) await page.click(`[data-do=tick][data-id=${x}]`);
  assert.match(await note(), /3 of 3 earned, none left/); assert.match(await note(), /extra habits still count/);
  assert.equal((await page.saved()).ledger.reduce((t, e) => t + e.xp, 0), 30);
});
check('B12: yesterday can be completed before its budget result is final', async ({ start }) => {
  const page = await start(seed({ startedDay: yesterday, settings: { budget: 9_000_000 }, expenses: [expense('y', 100, 'Tea', { day: yesterday, createdDay: yesterday })] }));
  assert.equal(Object.keys((await page.saved()).budgetDays).length, 0);
  await page.click('#check [data-do=expense]'); await page.fill({ amount: '80000', note: 'Forgotten' }); await page.submit();
  await page.wait(() => /₹80,001/.test(document.querySelector('#check')?.innerText)); await page.click('#check [data-do=closeDay]');
  const s = await page.saved(); assert.equal(s.budgetDays[yesterday].kept, false); assert.equal(await page.run(() => document.querySelector('#check')), null);
});
check('B13: HTML in a restored backup is shown as text everywhere and never runs', async ({ start }) => {
  const page = await start(seed(), '#profile');
  const profile = { age: 21, height: null, weight: null, daysPerWeek: 3, goal: 'muscle', experience: 'beginner', place: 'gym', injuries: [], equipment: [] };
  const evil = seed({ profile, settings: { budget: 100000 }, quests: [habit('h', EVIL, { type: 'count', unit: '<b>x</b>', target: 5, reminder: '00:01' }), habit('z', EVIL, { archived: true })], expenses: [expense('e', 100, EVIL, { billId: 'b' })],
    bills: [{ id: 'b', name: EVIL, category: 'Bills', amount: 5, day: 3, from: day.slice(0, 7), until: null, skipped: [] }], workout: { day, title: EVIL, plan: [{ exerciseId: 'push_up', sets: 2, reps: '<img src=x>', rest: 60 }], sets: [], swaps: [] }, workoutLogs: [{ id: 'l', day, title: EVIL, sets: [{ exerciseId: 'push_up', reps: 5, weight: 0 }] }] });
  await page.run((text) => { const input = document.querySelector('[data-restore]'), data = new DataTransfer(); data.items.add(new File([text], 'b.json')); input.files = data.files; input.dispatchEvent(new Event('change', { bubbles: true })); }, evil);
  await page.click('dialog[open] .btn.wide'); await page.wait(() => JSON.parse(localStorage.getItem('kept')).quests.length === 2);
  for (const tab of ['today', 'train', 'quests', 'money', 'profile']) {
    await page.tab(tab);
    assert.deepEqual(await page.run(() => [document.querySelectorAll('main img, main b:not(.num):not(.hp b)').length, !!window.hacked]), [0, false], tab);
  }
  await page.tab('train'); assert.ok((await page.run(() => document.querySelector('main').innerText)).includes('2 sets of <img src=x>'));
  await page.tab('quests'); await page.click('.habit [data-do=quest]'); assert.equal(await page.run(() => document.querySelectorAll('dialog img, dialog b').length), 0);
  await page.press('Cancel'); await page.tab('money'); await page.click('[data-do=bill]'); assert.equal(await page.run(() => document.querySelectorAll('dialog img').length + !!window.hacked), 0);
});
check('B16: the logo is served as an SVG image and loads', async ({ start, base }) => {
  const r = await fetch(`${base}logo.svg`); assert.equal(r.headers.get('content-type'), 'image/svg+xml');
  const page = await start();
  assert.equal(await page.run(() => new Promise((done) => { const i = new Image(); i.onload = () => done(i.naturalWidth > 0); i.onerror = () => done(false); i.src = 'logo.svg'; })), true);
});
