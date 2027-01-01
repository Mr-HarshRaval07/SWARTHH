import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SITE, serve } from '../../tools/serve.mjs';
import { stamp } from '../../tools/stamp.mjs';
import { check, expense, habit, seed, today } from './setup.mjs';

/** A private copy of the site on its own port, so a test can change files or take the server down. */
async function copySite() {
  const folder = await mkdtemp(join(tmpdir(), 'swarthh-site-')), root = join(folder, 'site');
  await cp(SITE, root, { recursive: true }); await stamp(root);
  let server = await serve(root, 0);
  const { port } = server.address(), down = () => new Promise((done) => { server.close(done); server.closeAllConnections(); });
  return {
    base: `http://127.0.0.1:${port}/`, down, up: async () => { server = await serve(root, port); }, end: async () => { await down(); await rm(folder, { recursive: true, force: true }); },
    change: async (file, from, to) => { const path = join(root, file), text = await readFile(path, 'utf8'); assert.ok(text.includes(from)); await writeFile(path, text.replace(from, to)); },
    release: () => stamp(root),
  };
}
const installed = (page) => page.wait(() => navigator.serviceWorker.controller?.state === 'activated');
const cacheNames = (page) => page.run(() => caches.keys());

check('after one online visit the whole site works with no server, and keeps what is done offline', async ({ start }) => {
  const site = await copySite();
  try {
    const page = await start(seed({ quests: [habit('h1', 'Stretch')] }), '', { base: site.base });
    await installed(page);
    await site.down();
    await page.reload(); assert.match(await page.text(), /Stretch/);
    for (const tab of ['train', 'quests', 'money', 'profile', 'today']) await page.tab(tab);
    await page.click('[data-do=tick][data-id=h1]');
    await page.reload(); assert.equal((await page.saved()).completions.h1[today()].done, true);
    assert.ok(await page.run(async () => { const i = new Image(); i.src = 'icons/icon-192.png'; await i.decode(); return i.naturalWidth === 192; }));
    // The demo is the same page, and unknown pages get an explanation instead of the browser's error.
    await page.goto(`${site.base}?demo`); assert.match(await page.text(), /demo with invented data/);
    page.expected = /ERR_CONNECTION_REFUSED/;
    await page.run((u) => { location.href = u; }, `${site.base}no-such-page`);
    await page.wait(() => /isn't saved offline/.test(document.body.innerText)); assert.equal(await page.run(() => document.querySelector('a').href), site.base);
    await site.up();
    await page.goto(site.base); assert.equal((await page.saved()).completions.h1[today()].done, true);
  } finally { await site.end(); }
});
check('everything new works with no server, even screens never opened before', async ({ start }) => {
  const site = await copySite();
  try {
    const page = await start(seed({ quests: [habit('h1', 'Stretch')] }), '', { base: site.base });
    await installed(page); await site.down(); await page.reload();
    await page.tab('code'); await page.click('[name="code-show"][value="all"]'); await page.wait(() => document.querySelectorAll('#code-list .item').length === 39);
    await page.tab('meditate'); await page.click('[data-do="soundPlay"]'); await page.wait(() => document.querySelector('.topbar [data-do="soundStop"]')); await page.click('.topbar [data-do="soundStop"]');
    await page.click('[data-do="meditateStart"]'); await page.wait(() => document.querySelector('[data-session-clock]')); await page.click('[data-do="sessionDrop"]');
    await page.tab('timer'); await page.tab('life'); await page.tab('reset');
    for (const id of ['rain', 'waves']) { await page.click(`[data-do="resetOpen"][data-id="${id}"]`); await page.wait(() => document.querySelector('#stage[open] canvas')?.width > 0); await page.reload(); }
    for (const palette of ['ocean', 'lavender']) { await page.tab('profile'); await page.click(`[name="palette"][value="${palette}"]`); await page.wait((x) => document.documentElement.dataset.palette === x, palette); }
  } finally { await site.end(); }
});
check('going offline and coming back is shown', async ({ start }) => {
  const page = await start(seed({ quests: [habit('h1', 'Stretch')] })), net = (offline) => page.call('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await net(true); await page.wait(() => /You're offline\. Everything here still works/.test(document.querySelector('#main').innerText));
  await net(false); await page.wait(() => /back online/.test(document.querySelector('#toast').innerText)); assert.doesNotMatch(await page.run(() => document.querySelector('#main').innerText), /offline/);
});
check('a new version waits for a tap, then replaces every file at once, and data stays', async ({ start }) => {
  const site = await copySite();
  try {
    const page = await start(seed({ expenses: [expense('e1', 4200, 'Lunch')] }), '', { base: site.base });
    await installed(page); const [old] = await cacheNames(page), before = await page.run(() => localStorage.getItem('kept'));
    await site.change('js/ui/today.js', 'Surprise quest</h2>', 'Surprise quest TWO</h2>'); await site.change('style.css', ':root {', ':root { --test-version: two;'); await site.release();
    await page.reload(); await page.wait(() => /new version of SWARTHH is ready/.test(document.body.innerText));
    const look = () => page.run(() => [/Surprise quest TWO/.test(document.body.innerText), getComputedStyle(document.documentElement).getPropertyValue('--test-version').trim()]);
    // Until the tap, reloading keeps showing the old version, whole.
    await page.reload(); assert.deepEqual(await look(), [false, '']);
    await page.press('Update now'); await page.wait(() => /Surprise quest TWO/.test(document.body.innerText));
    assert.deepEqual(await look(), [true, 'two']);
    const names = await cacheNames(page); assert.equal(names.length, 1); assert.notEqual(names[0], old);
    assert.equal(await page.run(() => localStorage.getItem('kept')), before);
    await site.down(); await page.reload(); assert.deepEqual(await look(), [true, 'two']);
  } finally { await site.end(); }
});
check('another open tab is told about the update instead of being reloaded', async ({ start }) => {
  const site = await copySite();
  try {
    const one = await start(seed(), '', { base: site.base }); await installed(one);
    const two = await start(null, '', { base: site.base }); await installed(two);
    await site.change('js/ui/today.js', 'Surprise quest</h2>', 'Surprise quest TWO</h2>'); await site.release();
    await one.reload(); await one.press('Update now');
    await two.wait(() => /updated in another tab/.test(document.body.innerText)); await two.press('Reload');
    await two.wait(() => /Surprise quest TWO/.test(document.body.innerText));
  } finally { await site.end(); }
});
check('a half-uploaded version is refused and the working one stays', async ({ start }) => {
  const site = await copySite();
  try {
    const page = await start(seed(), '', { base: site.base }); await installed(page); const names = await cacheNames(page);
    await site.change('js/ui/today.js', 'Surprise quest</h2>', 'Surprise quest TWO</h2>'); await site.release();
    await site.change('js/ui/today.js', 'Surprise quest TWO</h2>', 'Surprise quest BROKEN</h2>');
    const result = await page.run(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update().catch(() => {}); const w = r.installing; if (w) await new Promise((done) => { w.onstatechange = () => { if (w.state !== 'installing') done(); }; }); return [w?.state, !!r.waiting]; });
    assert.deepEqual(result, ['redundant', false]); assert.deepEqual(await cacheNames(page), names);
    await page.reload(); assert.doesNotMatch(await page.text(), /BROKEN|new version/);
  } finally { await site.end(); }
});
check('a locked older version can fetch the update that understands the data', async ({ start }) => {
  const site = await copySite();
  try {
    const page = await start(JSON.stringify({ version: 8, expenses: [] }), '', { base: site.base }); await installed(page);
    await page.press('Check for an update'); await page.wait(() => /newest version available/.test(document.body.innerText));
    await site.change('js/storage/schema.js', 'VERSION = 7', 'VERSION = 8'); await site.release();
    await page.press('Check for an update'); await page.wait(() => document.querySelector('#main').dataset.tab === 'today');
  } finally { await site.end(); }
});
check('the browser accepts the site as an installable app', async ({ start }) => {
  const page = await start(null, '#profile'); await installed(page);
  const { installabilityErrors } = await page.call('Page.getInstallabilityErrors');
  // Test users are private windows, which can never install anything. Nothing else may be wrong.
  assert.deepEqual(installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito'), []);
  const { errors, data } = await page.call('Page.getAppManifest'); assert.deepEqual(errors, []); assert.equal(JSON.parse(data).name, 'SWARTHH');
  await page.wait(() => /Ready to work offline/.test(document.body.innerText));
  await page.run(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = true; }; dispatchEvent(e); });
  await page.press('Install SWARTHH'); assert.equal(await page.run(() => window.asked), true);
});
check('GitHub Pages: the site works under /SWARTHH/, offline too, and stays inside its folder', async ({ start }) => {
  const folder = await mkdtemp(join(tmpdir(), 'swarthh-pages-')); await cp(SITE, join(folder, 'SWARTHH'), { recursive: true }); const server = await serve(folder, 0), base = `http://127.0.0.1:${server.address().port}/SWARTHH/`;
  try {
    const page = await start(seed({ quests: [habit('h1', 'Stretch')] }), '', { base }); await installed(page);
    assert.equal(await page.run(() => navigator.serviceWorker.getRegistration().then((r) => new URL(r.scope).pathname)), '/SWARTHH/');
    assert.deepEqual(await page.run(() => performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname).filter((x) => !x.startsWith('/SWARTHH/'))), []);
    const { url, errors } = await page.call('Page.getAppManifest'); assert.ok(url.endsWith('/SWARTHH/manifest.webmanifest')); assert.deepEqual(errors, []);
    await new Promise((done) => { server.close(done); server.closeAllConnections(); });
    await page.reload(); assert.match(await page.text(), /Stretch/); await page.tab('code'); await page.click('[name="code-show"][value="all"]'); await page.wait(() => document.querySelectorAll('#code-list .item').length === 39);
  } finally { server.closeAllConnections(); server.close(); await rm(folder, { recursive: true, force: true }); }
});
