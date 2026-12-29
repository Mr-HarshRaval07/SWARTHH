import assert from 'node:assert/strict';
import { check, expense, seed, today } from './setup.mjs';

/** Puts a picture, or any file, into the form the way the file picker does. */
const pick = (p, { width = 1600, height = 2400, colour = '#fff', type = 'image/jpeg', name = 'r.jpg', raw = null } = {}) => p.run(async (o) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: o.width, height: o.height }), c = canvas.getContext('2d'); c.fillStyle = o.colour; c.fillRect(0, 0, o.width, o.height); c.fillStyle = '#000'; c.font = '60px serif'; c.fillText('TOTAL 450.00', 100, 300);
  const blob = o.raw ? new Blob([o.raw], { type: o.type }) : await new Promise((r) => { canvas.toBlob(r, o.type); }), t = new DataTransfer(); t.items.add(new File([blob], o.name, { type: o.type }));
  const input = [...document.querySelectorAll('#sheet [data-receipt-file]')].at(-1); input.files = t.files; input.dispatchEvent(new Event('change', { bubbles: true }));
}, { width, height, colour, type, name, raw });
const open = async (p, selector = '[data-do="expense"]') => { await p.click(selector); await p.wait(() => document.querySelector('#sheet').open); await p.run(() => { document.querySelector('#receipt').open = true; }); };
const note = (p, words) => p.wait((w) => document.querySelector('[data-receipt-note]')?.textContent.includes(w), words);
const stored = (p) => p.run(() => new Promise((r) => { const o = indexedDB.open('swarthh-receipts', 1); o.onsuccess = () => { const q = o.result.transaction('receipts').objectStore('receipts').getAll(); q.onsuccess = async () => { o.result.close(); r(await Promise.all(q.result.map(async (x) => { const blob = new Blob([x.bytes]), b = await createImageBitmap(blob), head = new Uint8Array(x.bytes); return { id: x.id, type: head[0] === 0xff && head[1] === 0xd8 ? 'image/jpeg' : '?', size: blob.size, width: b.width, height: b.height }; }))); }; }; o.onupgradeneeded = () => { o.transaction.abort(); r([]); }; }));
const closed = (p) => p.wait(() => !document.querySelector('#sheet').open);

check('receipt: picture is shrunk, kept only on Save, shown again, warned about twice, and removed', async ({ start }) => {
  const p = await start(seed(), '#money');
  await open(p); await pick(p); await note(p, 'Picture ready'); assert.deepEqual(await stored(p), [], 'nothing is stored before Save');
  await p.click('#sheet [data-close]'); await closed(p); assert.deepEqual(await stored(p), []); assert.equal((await p.saved()).expenses.length, 0);
  await open(p); await pick(p); await note(p, 'Picture ready'); await p.fill({ amount: '450', note: 'Groceries', details: 'Rice' }); await p.submit(); await closed(p);
  const [pic] = await stored(p), [e] = (await p.saved()).expenses; assert.equal(e.receipt, pic.id); assert.equal(e.details, 'Rice'); assert.equal(pic.type, 'image/jpeg'); assert.equal(pic.height, 1280); assert.ok(pic.size < 300_000);
  // The same picture again: a warning first, and saving once more is allowed.
  await open(p); await pick(p); await note(p, 'already attached to Groceries'); await p.fill({ amount: '99' }); await p.submit(); await p.wait(() => /Tap Save again/.test(document.querySelector('#sheet .error').textContent)); assert.equal((await p.saved()).expenses.length, 1);
  await p.submit(); await p.submit().catch(() => {}); await closed(p); assert.equal((await p.saved()).expenses.length, 2, 'two quick taps save one expense');
  await p.reload(); await open(p, `[data-do="expense"][data-id="${e.id}"]`); await p.wait(() => document.querySelector('#sheet img.receipt')?.naturalWidth > 0);
  await p.click('[data-receipt-remove]'); await p.submit(); await closed(p); assert.equal((await p.saved()).expenses.find((x) => x.id === e.id).receipt, undefined);
  assert.equal((await stored(p)).length, 2, 'Undo still needs it'); await p.press('Undo'); await p.wait(() => JSON.parse(localStorage.kept).expenses.every((x) => x.receipt));
});
check('receipt: wrong files are refused with a reason, and the expense can still be saved', async ({ start }) => {
  const p = await start(seed(), '#money'); await open(p);
  await pick(p, { type: 'image/heic', name: 'a.heic', raw: 'x' }); await note(p, 'HEIC'); await pick(p, { type: 'image/svg+xml', name: 'a.svg', raw: '<svg onload="alert(1)"/>' }); await note(p, 'Choose a JPEG'); await pick(p, { type: 'image/png', name: 'a.png', raw: 'not a picture' }); await note(p, "couldn't be opened");
  await pick(p, { type: 'image/png', name: 'big.png', raw: 'x'.repeat(15_000_001) }); await note(p, 'over 15 MB');
  await p.fill({ amount: '12,50' }); await p.submit(); await closed(p); const [e] = (await p.saved()).expenses; assert.equal(e.amount, 1250); assert.equal(e.receipt, undefined);
});
check('receipt text: fills the form for checking, saves nothing by itself, and warns about the same purchase', async ({ start }) => {
  const p = await start(seed({ expenses: [expense('old', 51556, 'Balaji')] }), '#money'); await open(p);
  const day = today(), text = `SRI BALAJI STORES\nDate ${day}\nRice 5kg 425.00\nSub total 491.00\nGrand Total 515.56\nUPI`;
  await p.run((t) => { document.querySelector('#receipt-text').open = true; document.querySelector('[data-receipt-text]').value = t; }, text); await p.click('[data-receipt-read]'); await note(p, 'Check everything against the receipt');
  assert.deepEqual(await p.run(() => { const f = document.querySelector('#sheet form').elements; return [f.amount.value, f.note.value, f.day.value, f.details.value]; }), ['515.56', 'SRI BALAJI STORES', day, 'Rice 5kg 425\nPaid by UPI']);
  assert.match(await p.run(() => document.querySelector('[data-reading]').textContent), /515\.56/); assert.equal((await p.saved()).expenses.length, 1);
  await p.submit(); await p.wait(() => /already saved/.test(document.querySelector('#sheet .error').textContent)); await p.submit(); await closed(p); assert.equal((await p.saved()).expenses.length, 2);
  assert.doesNotMatch(await p.run(() => localStorage.kept), /Sub total/, 'the pasted text itself is not kept');
});
check('receipt: the backup file holds the picture, and restoring it on another device brings it back', async ({ start, base, user }) => {
  const before = 'window.showSaveFilePicker = undefined; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { if (b.type === "application/json") window.lastFile = b; return make(b); };', p = await start(seed(), '#money', { before });
  await open(p); await pick(p, { colour: '#def' }); await note(p, 'Picture ready'); await p.fill({ amount: '77' }); await p.submit(); await closed(p);
  await p.tab('profile'); await p.wait(() => /1, 0\.\d MB of 60 MB/.test(document.querySelector('#main').textContent)); await p.click('[data-do="backup"]'); await p.wait(() => window.lastFile); const file = await p.run(() => window.lastFile.text()); await p.submit(); await closed(p);
  assert.equal(JSON.parse(file).receipts.length, 1);
  await p.run(() => new Promise((r) => { const o = indexedDB.open('swarthh-receipts', 1); o.onsuccess = () => { const t = o.result.transaction('receipts', 'readwrite'); t.objectStore('receipts').clear(); t.oncomplete = r; }; })); await p.run(() => { localStorage.kept = JSON.stringify({ ...JSON.parse(localStorage.kept), expenses: [] }); }); await p.reload(); assert.deepEqual(await stored(p), []);
  const bad = JSON.parse(file); bad.receipts.push({ id: 'evil', data: 'PHN2Zz4=' }, { id: '../x', data: 5 }, null);
  await p.run((t) => { const d = new DataTransfer(); d.items.add(new File([t], 'b.json', { type: 'application/json' })); const i = document.querySelector('[data-restore]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); }, JSON.stringify(bad));
  await p.wait(() => document.querySelector('#sheet').open); await p.submit(); await p.wait(() => /1 receipt picture/.test(document.querySelector('#toast').textContent)); assert.equal((await stored(p)).length, 1); assert.equal((await p.saved()).expenses[0].amount, 7700);
});
