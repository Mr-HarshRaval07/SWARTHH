import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { backupStatus } from '../site/js/domain/backup.js';
import { sanitize } from '../site/js/storage/schema.js';
import { stamped } from '../tools/stamp.mjs';
import { TODAY, quest, state } from './helpers.mjs';

const site = new URL('../site/', import.meta.url);
test('the service worker lists every file the app needs exactly as it is now (if this fails, run: npm run stamp)', async () => {
  assert.equal(await readFile(new URL('sw.js', site), 'utf8'), await stamped());
});
test('every file the page and manifest point to exists', async () => {
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', site), 'utf8')), html = await readFile(new URL('index.html', site), 'utf8');
  const paths = [...manifest.icons.map((i) => i.src), ...[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1])];
  assert.ok(paths.length >= 8); for (const p of paths) await access(new URL(p, site));
});
test('backup reminders: weekly at first, then monthly, and "Later" waits a week', () => {
  const since = (last, startedDay = '2026-01-01', snoozed = null) => { const { level, ask } = backupStatus(state({ startedDay, quests: [quest('q')], backup: { last, snoozed } }), TODAY); return `${level}${ask ? ' ask' : ''}`; };
  assert.equal(backupStatus(state(), TODAY).level, 'none');
  assert.equal(since(null, '2026-12-24'), 'ok'); assert.equal(since(null, '2026-12-23'), 'due ask'); assert.equal(since(null, '2026-11-30'), 'late ask');
  assert.equal(since('2026-12-01'), 'ok'); assert.equal(since('2026-11-30'), 'due ask'); assert.equal(since('2026-10-31'), 'late ask');
  assert.equal(since('2026-11-01', undefined, '2026-12-24'), 'due'); assert.equal(since('2026-11-01', undefined, '2026-12-23'), 'due ask');
});
test('a backup date in the future or in the wrong shape is not believed', () => {
  assert.deepEqual(sanitize({ ...state(), backup: { last: '2030-01-01', snoozed: 'soon' } }, TODAY).backup, { last: null, snoozed: null });
  assert.deepEqual(sanitize({ ...state(), backup: undefined }, TODAY).backup, { last: null, snoozed: null });
});
test('a shared link has a title, a text and a picture that exists and is small enough for chat apps', async () => {
  const { readFile } = await import('node:fs/promises'), html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8'), tag = (name) => new RegExp(`<meta property="og:${name}" content="([^"]+)"`).exec(html)?.[1];
  assert.ok(tag('title') && tag('description')); assert.match(tag('url'), /^https:\/\//); const at = tag('image').slice(tag('url').length); assert.equal(tag('image'), tag('url') + at);
  const picture = await readFile(new URL(`../site/${at}`, import.meta.url)); assert.ok(picture.length < 300_000); assert.deepEqual([...picture.subarray(0, 2)], [0xff, 0xd8]);
  assert.ok(!(await stamped()).includes(at), 'devices should not store a picture only chat apps use');
});
