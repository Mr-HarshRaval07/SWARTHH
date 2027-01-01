import assert from 'node:assert/strict';
import { addDays, check, expense, habit, seed, today } from './setup.mjs';

const day = today(), ago = (n) => addDays(day, -n);
/** Stands in for the save dialog, but writes a real file, in the browser's private file area. */
const PICKER = `window.showSaveFilePicker = async ({ suggestedName }) => { if (window.cancelSave) throw new DOMException('', 'AbortError'); window.savedAs = suggestedName; return (await navigator.storage.getDirectory()).getFileHandle(suggestedName, { create: true }); };`;
const NO_PICKER = 'delete window.showSaveFilePicker;';
const restore = (page, text) => page.run((t) => { const input = document.querySelector('[data-restore]'), data = new DataTransfer(); data.items.add(new File([t], 'b.json', { type: 'application/json' })); input.files = data.files; input.dispatchEvent(new Event('change', { bubbles: true })); }, text);

check('backup: success is recorded only once the file exists, and that file restores everything', async ({ start }) => {
  const page = await start(seed({ startedDay: ago(40), quests: [habit('h1', 'Stretch')], expenses: [expense('e1', 4200, 'Lunch')] }), '#profile', { before: PICKER });
  assert.match(await page.text(), /No backup saved yet[\s\S]*40 days without one/);
  await page.run(() => { window.cancelSave = true; }); await page.press('Save backup'); await page.wait(() => /doesn't count as a backup/.test(document.querySelector('#toast').innerText));
  assert.equal((await page.saved()).backup.last, null);
  await page.run(() => { window.cancelSave = false; }); await page.press('Save backup'); await page.wait(() => /Backup saved/.test(document.querySelector('#toast').innerText));
  assert.equal((await page.saved()).backup.last, day); assert.match(await page.text(), /Last backup:[^\n]*today/);
  const text = await page.run(async () => (await (await (await navigator.storage.getDirectory()).getFileHandle(window.savedAs)).getFile()).text());
  const before = await page.saved();
  await page.press('Start fresh'); await page.click('dialog[open] .btn.wide'); await page.wait(() => !JSON.parse(localStorage.getItem('kept')).expenses.length);
  await page.tab('profile'); await restore(page, text); await page.click('dialog[open] .btn.wide'); await page.wait(() => JSON.parse(localStorage.getItem('kept')).expenses.length);
  assert.deepEqual(await page.saved(), before);
});
check('backup: where the browser can\'t tell, the user is asked, and "Cancel" does not count', async ({ start }) => {
  const page = await start(seed({ quests: [habit('h1', 'Stretch')] }), '#profile', { before: NO_PICKER });
  await page.call('Page.setDownloadBehavior', { behavior: 'deny' });
  await page.press('Save backup'); await page.press('Cancel'); assert.equal((await page.saved()).backup.last, null);
  await page.press('Save backup'); await page.press('Yes, I can see the file'); await page.wait(() => /Backup saved/.test(document.querySelector('#toast').innerText)); assert.equal((await page.saved()).backup.last, day);
});
check('backup: the monthly reminder appears, can wait a week, and is never in the demo', async ({ start }) => {
  const page = await start(seed({ startedDay: ago(90), quests: [habit('h1', 'Stretch')], backup: { last: ago(31), snoozed: null } }));
  assert.match(await page.text(), /Time to save a backup[\s\S]*31 days ago/);
  await page.press('Later'); assert.doesNotMatch(await page.text(), /Time to save a backup/); assert.equal((await page.saved()).backup.snoozed, day);
  const late = await start(seed({ startedDay: ago(90), quests: [habit('h1', 'Stretch')], backup: { last: ago(61), snoozed: ago(7) } }));
  assert.match(await late.text(), /no recent backup/);
  const demo = await start(null, '?demo'); assert.doesNotMatch(await demo.text(), /backup/i);
});
check('backup: files from every older version restore, with a safety copy first', async ({ start }) => {
  const page = await start(seed({ expenses: [expense('now', 700, 'Mine')] }), '#profile');
  const v1 = { habits: [{ id: 'h', name: 'Read', days: [1, 2, 3, 4, 5, 6, 7], done: [ago(1)] }], expenses: [{ id: 'one', amount: 500, category: 'Food', note: 'v1', day: ago(1) }], budget: 9000, currency: '₹' };
  const { bills, budgetChecked, backup, ...base } = JSON.parse(seed({ quests: [habit('q2', 'Walk')] })), plain = ({ billId, ...e }) => ({ ...e, recurring: e.id === 'rent' });
  const v2 = { ...base, version: 2, expenses: [plain(expense('two', 800, 'v2')), plain(expense('rent', 90000, 'Rent', { category: 'Bills' }))] };
  const { backup: _, ...v3 } = JSON.parse(seed({ expenses: [expense('three', 900, 'v3')] }));
  for (const [file, id] of [[v1, 'one'], [v2, 'two'], [v3, 'three']]) {
    await restore(page, JSON.stringify(file)); await page.click('dialog[open] .btn.wide');
    await page.wait((x) => JSON.parse(localStorage.getItem('kept')).expenses.some((e) => e.id === x), id);
    const s = await page.saved(); assert.equal(s.version, 6); if (id === 'two') { assert.equal(s.bills.length, 1); assert.equal(s.bills[0].name, 'Rent'); assert.equal(s.quests[0].name, 'Walk'); }
  }
  assert.equal(await page.run(() => Object.keys(localStorage).filter((k) => k.startsWith('kept-copy:')).length), 3);
  await restore(page, '{"version":99}'); await page.wait(() => /newer version/.test(document.querySelector('#toast').innerText)); assert.equal((await page.saved()).expenses[0].id, 'three');
});
