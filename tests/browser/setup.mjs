import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './driver.mjs';
import { serve } from '../../tools/serve.mjs';
import { emptyState } from '../../site/js/storage/schema.js';
import { addDays, dayKey } from '../../site/js/domain/dates.js';

export { emptyState, addDays };
export const today = () => dayKey(new Date());
const LONG_AGO = '2026-01-01', ALL = [1, 2, 3, 4, 5, 6, 7];
export const habit = (id, name, extra = {}) => ({ id, name, type: 'habit', target: 10, archived: false, reminder: null, unit: '', schedule: [{ from: LONG_AGO, days: ALL }], ...extra });
export const expense = (id, amount, note, extra = {}) => ({ id, amount, day: today(), createdDay: today(), note, category: 'Food', corrected: false, billId: null, ...extra });
export const seed = ({ settings, ...extra } = {}) => { const base = emptyState(today(), 'INR'); return JSON.stringify({ ...base, person: { ...base.person, asked: true }, ...extra, settings: { ...base.settings, ...settings } }); };

/** One browser per test file. Every test gets a separate user with separate storage, so they can run together. */
export const check = (name, run) => tests.push([name, run]);
const tests = [];
setImmediate(() => describe('browser', { concurrency: 6 }, () => {
  let browser, server, base;
  before(async () => { [browser, server] = await Promise.all([launch(), serve(undefined, 0)]); base = `http://127.0.0.1:${server.address().port}/`; });
  after(async () => { await browser?.close(); server?.closeAllConnections(); server?.close(); });
  for (const [name, run] of tests) test(name, { timeout: 60_000 }, async () => {
    const user = await browser.user(), pages = [];
    /** Opens the site, first putting `data` in storage. Without data it is a first visit. */
    const start = async (data = null, where = '', options = {}) => {
      const page = await user.open(null, { ...options, before: `${options.before ?? ''};${data === null ? '' : `if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('kept', ${JSON.stringify(data)}); }`}` });
      pages.push(page); await page.goto((options.base ?? base) + where);
      return page;
    };
    await run({ start, base, user });
    for (const page of pages) assert.deepEqual(page.errors.filter((e) => !page.expected?.test(e)), [], 'errors in the browser console');
    await user.close();
  });
}));
