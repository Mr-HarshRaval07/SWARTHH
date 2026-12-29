import assert from 'node:assert/strict';
import { addDays, check, emptyState, expense, habit, seed, today } from './setup.mjs';

const day = today(), month = day.slice(0, 7);
const lastMonth = addDays(`${month}-01`, -1).slice(0, 7);
check('B4: the form shows how an amount was read, and refuses unclear ones', async ({ start }) => {
  const page = await start(seed(), '#money');
  await page.press('Add expense');
  await page.fill({ amount: '12,50', note: 'Coffee' });
  assert.match(await page.text(), /Will be saved as ₹12\.50/);
  await page.submit();
  await page.wait(() => !document.querySelector('dialog[open]'));
  assert.equal((await page.saved()).expenses[0].amount, 1250);
  await page.press('Add expense'); await page.fill({ amount: '1.250', note: 'Unclear' }); await page.submit();
  assert.match(await page.text(), /could mean two amounts/); assert.equal((await page.saved()).expenses.length, 1);
});
check('expenses can be added, edited, undone and deleted', async ({ start }) => {
  const page = await start(seed(), '#money');
  await page.press('Add expense'); await page.fill({ amount: '100', note: 'Lunch', category: 'Fun' }); await page.submit();
  await page.wait(() => document.querySelector('.list [data-do=expense]')); await page.click('.list [data-do=expense]');
  await page.fill({ amount: '250.75' }); await page.submit();
  await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses[0].amount === 25075);
  assert.equal((await page.saved()).expenses[0].category, 'Fun');
  await page.press('Undo'); await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses[0].amount === 10000);
  await page.click('.list [data-do=expense]'); await page.press('Delete expense');
  assert.equal((await page.saved()).expenses.length, 0);
});
check('B3: adding knee and lower back pain changes an open workout at once', async ({ start }) => {
  const profile = { age: 21, height: null, weight: null, daysPerWeek: 3, goal: 'muscle', experience: 'beginner', place: 'gym', injuries: [], equipment: [] };
  const page = await start(seed({ profile }), '#train');
  await page.press('Start workout');
  assert.match(await page.text(), /Chair squat/);
  await page.run(() => { const f = document.querySelector('form.log'); f.elements.reps.value = '10'; f.requestSubmit(); });
  await page.tab('profile'); await page.click('[data-do=profile]'); await page.fill({ injuries: ['knee', 'lower_back'] }); await page.submit();
  await page.tab('train');
  const shown = await page.run(() => [...document.querySelectorAll('main section h2')].map((h) => h.textContent)), text = await page.text();
  for (const gone of ['Chair squat', 'One-arm dumbbell row', 'Front plank']) assert.ok(!shown.includes(gone), gone);
  assert.match(text, /can't diagnose an injury/); assert.match(text, /Chair squat was removed \(knee\)/); assert.doesNotMatch(text, /is safe for your|safely/);
  assert.equal((await page.saved()).workout.sets.length, 1);
});
check('B7: a bill survives renaming, skipped months and same-category neighbours', async ({ start }) => {
  const bill = (id, name, amount, from = lastMonth) => ({ id, name, category: 'Bills', amount, day: 3, from, until: null, skipped: [] });
  const early = addDays(`${lastMonth}-01`, -40).slice(0, 7);
  const page = await start(seed({ settings: { budget: 5000000 }, bills: [bill('rent', 'Rent', 500000, early), bill('net', 'Internet', 60000)], expenses: [expense('p1', 500000, 'Rent', { billId: 'rent', day: `${early}-03`, createdDay: `${early}-03`, category: 'Bills' })] }), '#money');
  await page.click('[data-do=bill][data-id=rent]'); await page.fill({ name: 'Rent new flat', amount: '5500' }); await page.submit();
  await page.click('[data-do=payBill][data-id=rent]');
  let s = await page.saved();
  assert.equal(s.bills.length, 2); assert.deepEqual([s.bills[0].name, s.bills[0].amount, s.bills[1].name], ['Rent new flat', 550000, 'Internet']);
  assert.equal(s.expenses.length, 2); assert.equal(s.expenses[1].billId, 'rent'); assert.equal(s.expenses[0].note, 'Rent');
  assert.equal(await page.run(() => document.querySelectorAll('[data-do=payBill]').length), 1);
  await page.press('Undo'); assert.equal((await page.saved()).expenses.length, 1);
});
check('B7: marking an expense as a monthly bill makes one bill, and unmarking removes it', async ({ start }) => {
  const page = await start(seed(), '#money');
  await page.press('Add expense'); await page.fill({ amount: '499', note: 'Phone', monthly: true }); await page.submit();
  await page.wait(() => document.querySelector('[data-bill]'));
  let s = await page.saved(); assert.equal(s.bills.length, 1); assert.equal(s.expenses[0].billId, s.bills[0].id);
  await page.click('.list [data-do=expense]'); await page.fill({ monthly: false }); await page.submit();
  s = await page.saved(); assert.equal(s.bills.length, 0); assert.equal(s.expenses[0].billId, null);
});
check('B2: three years of history, and the model is trained only once a day', async ({ start }) => {
  const from = addDays(day, -1095), quests = Array.from({ length: 10 }, (_, i) => habit(`h${i}`, `Habit ${i}`, { schedule: [{ from, days: [1, 2, 3, 4, 5, 6, 7] }] })), completions = {};
  quests.forEach((q, i) => { completions[q.id] = {}; for (let d = from, n = 0; d < day; d = addDays(d, 1), n++) if ((n * 7 + i * 3) % 10 < 7) completions[q.id][d] = { done: true }; });
  const page = await start(seed({ startedDay: from, quests, completions }));
  const first = await page.wait(() => localStorage.getItem('kept-models'));
  const slowest = await page.run(async () => { let worst = 0; for (let i = 0; i < 8; i++) { const t = performance.now(); document.querySelector(`[data-do=tick][data-id=h${i}]`).click(); worst = Math.max(worst, performance.now() - t); await new Promise((r) => setTimeout(r, 30)); } return worst; });
  assert.equal(await page.run(() => localStorage.getItem('kept-models')), first);
  // Generous, because other tests run at the same moment. The real figure comes from tools/bench.mjs.
  assert.ok(slowest < 400, `slowest tap ${slowest} ms`);
  await page.reload(); await page.run(() => new Promise((r) => setTimeout(r, 500))); assert.equal(await page.run(() => localStorage.getItem('kept-models')), first);
});
check('a version 2 save opens, upgrades and keeps a safety copy', async ({ start }) => {
  const { bills, ...old } = JSON.parse(seed()), { billId, ...e } = expense('r', 90000, 'Rent', { category: 'Bills' });
  const raw = JSON.stringify({ ...old, version: 2, expenses: [{ ...e, recurring: true }] }), page = await start(raw, '#money');
  const s = await page.saved(); assert.equal(s.version, 5); assert.equal(s.bills[0].name, 'Rent');
  assert.ok(await page.run((r) => Object.keys(localStorage).some((k) => k.startsWith('kept-copy:') && localStorage.getItem(k) === r), raw));
});
