import test from 'node:test';
import assert from 'node:assert/strict';
import { TODAY, expense, state } from './helpers.mjs';
import { readReceipt } from '../site/js/domain/receiptText.js';
import { createReceipts } from '../site/js/storage/receipts.js';
import { sanitize } from '../site/js/storage/schema.js';

const read = (text, more = {}) => readReceipt(text, { today: TODAY, ...more });
test('receipt text: an Indian bill with GST', () => {
  const r = read('SRI BALAJI STORES\n12 MG Road, Ahmedabad 380001\nGSTIN 24ABCDE1234F1Z5\nBill No 48213   Date: 28/12/2026\nRice 5kg   425.00\nMilk 2 x 33.00   66.00\nSub Total   491.00\nCGST 2.5%   12.28\nSGST 2.5%   12.28\nGrand Total   ₹515.56\nCash 1,000.00\nChange 484.44\nThank you');
  assert.equal(r.shop, 'SRI BALAJI STORES'); assert.equal(r.total, 51556); assert.equal(r.day, '2026-12-28'); assert.equal(r.unsureDate, false); assert.equal(r.tax, 2456); assert.equal(r.paid, 'Cash');
  assert.deepEqual(r.items.map((x) => x.amount), [42500, 6600]);
});
test('receipt text: decimal commas, amounts on the next line, and other date styles', () => {
  const r = read('Bäckerei Schmidt\n03.12.2026 09:14\nBrot 3,40\nTOTAL\n1.234,50', { locale: 'de-DE' });
  assert.equal(r.total, 123450); assert.equal(r.day, '2026-12-03'); assert.equal(r.unsureDate, true);
  assert.equal(read('Shop\n31/12/2026').day, null, 'the future is never a purchase date'); assert.equal(read('Shop\n03/12/2026', { monthFirst: true }).day, '2026-03-12');
  assert.equal(read('Store\nDec 5, 2026\nTotal $9.99').day, '2026-12-05'); assert.equal(read('Store\n5 December 2026').day, '2026-12-05'); assert.equal(read('Store\n2026-11-30').day, '2026-11-30');
  assert.equal(read('Store\n11/11/2026').unsureDate, false); assert.equal(read('Store\n25/11/26').day, '2026-11-25');
});
test('receipt text: what is not there is not invented', () => {
  const r = read('Cafe Blue\nPhone 9876543210\nSub total 90\nTotal items 3\nTotal savings 40');
  assert.equal(r.total, null); assert.equal(r.day, null); assert.equal(r.tax, null); assert.equal(r.paid, null);
  assert.equal(read('Shop\nTotal 1,234.5678').total, null); assert.equal(read('Total 1.234', { locale: 'en-IN' }).unclear, true);
  assert.deepEqual(read(''), { shop: null, total: null, unclear: false, day: null, unsureDate: false, future: false, tax: null, paid: null, items: [] });
  assert.equal(read('A\n99/99/2026').day, null); assert.equal(read('Shop\nTotal 10\n' + 'x'.repeat(200_000)).total, 1000);
});
test('receipt pictures: old unused ones go, new or mentioned ones stay', async () => {
  const kept = new Map(), box = { get: async (id) => kept.get(id), all: async () => [...kept.values()], put: async (r) => { kept.set(r.id, r); }, remove: async (id) => { kept.delete(id); } }, r = createReceipts({ box });
  for (const id of ['used-1', 'copy-1', 'gone-1']) await r.add({ id, blob: new Blob(['x'.repeat(1000)]), hash: id });
  assert.deepEqual(r.info, { count: 3, bytes: 3000 }); assert.equal((await r.twin('used-1')).id, 'used-1'); assert.equal(await r.twin('other'), null);
  await r.tidy(['"receipt":"used-1"', '"receipt":"copy-1"']); assert.equal(kept.size, 3, 'less than a day old');
  await r.tidy(['"receipt":"used-1"', '"receipt":"copy-1"'], Date.now() + 2 * 86_400_000); assert.deepEqual([...kept.keys()], ['used-1', 'copy-1']);
  await assert.rejects(r.add({ id: 'big', blob: { size: 61_000_000 }, hash: '' }), /limit/);
  const full = createReceipts({ box: { ...box, put: async () => { throw new Error('QuotaExceededError'); } } }); await assert.rejects(full.add({ id: 'z', blob: new Blob(['a']), hash: '' }), /couldn't be stored/);
});
test('receipt fields of an expense survive a backup, and bad ones are dropped', () => {
  const s = sanitize({ ...state(), expenses: [expense('a', TODAY, 100, { receipt: 'pic-1', details: ' Rice ' }), expense('b', TODAY, 100, { receipt: '<img>', details: 5 })] }, TODAY);
  assert.equal(s.expenses[0].receipt, 'pic-1'); assert.equal(s.expenses[0].details, 'Rice'); assert.ok(!('receipt' in s.expenses[1]) && !('details' in s.expenses[1]));
});
