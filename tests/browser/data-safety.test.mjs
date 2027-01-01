import assert from 'node:assert/strict';
import { check, seed, today, emptyState, habit, expense } from './setup.mjs';

const day = today();
check('delete an expense, tick a habit, Undo: the expense returns and the habit stays ticked', async ({ start }) => {
  const page = await start(seed({ quests: [habit('h1', 'Stretch')], expenses: [expense('e1', 5000, 'Lunch')] }), '#money');
  await page.click('[data-do=expense][data-id=e1]'); await page.press('Delete expense');
  await page.tab('today'); await page.click('[data-do=tick][data-id=h1]');
  await page.tab('profile'); await page.click('[data-do=undoEntry][data-index="1"]');
  const s = await page.saved();
  assert.equal(s.expenses.length, 1); assert.equal(s.expenses[0].id, 'e1'); assert.equal(s.completions.h1[day].done, true);
  assert.equal(s.ledger.reduce((t, e) => t + e.xp, 0), 10);
});
check('several actions can be undone one by one from Recent changes, in any safe order', async ({ start }) => {
  const page = await start(seed({ expenses: [expense('e1', 100, 'One'), expense('e2', 200, 'Two')] }), '#money');
  for (const id of ['e1', 'e2']) { await page.click(`[data-do=expense][data-id=${id}]`); await page.press('Delete expense'); }
  await page.tab('profile');
  await page.click('[data-do=undoEntry][data-index="1"]');
  assert.deepEqual((await page.saved()).expenses.map((e) => e.id), ['e1']);
  await page.click('[data-do=undoEntry][data-index="0"]');
  assert.deepEqual((await page.saved()).expenses.map((e) => e.id).sort(), ['e1', 'e2']);
});
check('newer data locks the app, nothing writes over it, and recovery keeps the original', async ({ start }) => {
  const raw = JSON.stringify({ ...emptyState(day), version: 99, future: 'keep me', expenses: [expense('real', 999, 'Precious')] });
  const page = await start(raw);
  assert.match(await page.text(), /newer version/); assert.equal(await page.run(() => document.querySelectorAll('#tabs a').length), 0);
  for (const tab of ['money', 'profile', 'quests', 'train']) { await page.run((t) => { location.hash = t; }, tab); assert.match(await page.text(), /newer version/); }
  assert.equal(await page.run(() => localStorage.getItem('kept')), raw);
  await page.press('Start with empty data');
  await page.press('Cancel');
  assert.equal(await page.run(() => localStorage.getItem('kept')), raw);
  await page.press('Start with empty data'); await page.click('dialog[open] .btn.wide');
  await page.wait(() => !document.querySelector('#recovery'));
  assert.ok(await page.run((r) => Object.keys(localStorage).some((k) => k.startsWith('kept-copy:') && localStorage.getItem(k) === r), raw));
  await page.tab('profile'); assert.match(await page.text(), /Data from a newer version/);
});
check('a newer version saving in another tab locks this one instead of being overwritten', async ({ start }) => {
  const page = await start(seed({ quests: [habit('h1', 'Stretch')] }));
  const newer = JSON.stringify({ ...emptyState(day), version: 99, note: 'from the future' });
  // Written without a storage event, as if the tab had been asleep.
  await page.run((t) => localStorage.setItem('kept', t), newer);
  await page.click('[data-do=tick][data-id=h1]');
  await page.wait(() => document.querySelector('#recovery'));
  assert.equal(await page.run(() => localStorage.getItem('kept')), newer);
});
check('damaged data is left untouched until the user chooses', async ({ start }) => {
  const page = await start('{"version":3,"quests":[');
  assert.match(await page.text(), /can't be read/i); assert.equal(await page.run(() => localStorage.getItem('kept')), '{"version":3,"quests":[');
});
check('restoring a backup file asks first, keeps a safety copy, and the copy can be restored', async ({ start }) => {
  const page = await start(seed({ expenses: [expense('mine', 700, 'Mine')] }), '#profile');
  const file = seed({ expenses: [expense('old', 300, 'From file')] });
  await page.run((text) => { const input = document.querySelector('[data-restore]'), data = new DataTransfer(); data.items.add(new File([text], 'b.json', { type: 'application/json' })); input.files = data.files; input.dispatchEvent(new Event('change', { bubbles: true })); }, file);
  await page.wait(() => document.querySelector('dialog[open]'));
  assert.equal((await page.saved()).expenses[0].id, 'mine');
  await page.click('dialog[open] .btn.wide');
  await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses[0].id === 'old');
  await page.click('[data-do=copyRestore]'); await page.click('dialog[open] .btn.wide');
  await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses[0].id === 'mine');
});
