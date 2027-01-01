import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { check, seed } from './setup.mjs';

const fake = "Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied = t; } } });";
/** Puts an invented address in the page that is open, and draws Profile again. */
const withAddress = async (p, email) => { await p.run(async (e) => { (await import('./js/ui/contact.js')).MAKER.email = e; }, email); await p.tab('today'); await p.tab('profile'); };

check('Talk to Harsh: three messages in the user\'s own email app, with help numbers next to them', async ({ start }) => {
  const p = await start(seed(), '#profile', { before: fake }), version = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version; await withAddress(p, 'maker@example.org');
  const mails = await p.run(() => [...document.querySelectorAll('#contact a[href^="mailto:"]')].map((a) => { const u = new URL(a.href); return [u.pathname, u.searchParams.get('subject'), u.searchParams.get('body')]; }));
  assert.deepEqual(mails.map((m) => m.slice(0, 2)), [['maker@example.org', 'Hello from SWARTHH'], ['maker@example.org', 'A problem in SWARTHH'], ['maker@example.org', 'An idea for SWARTHH']]);
  assert.match(mails[1][2], new RegExp(`What happened[\\s\\S]*Version ${version.replaceAll('.', '\\.')}, [^,]+, browser$`)); assert.doesNotMatch(mails[0][2] + mails[2][2], /Version/);
  await p.press('Copy the address'); await p.wait(() => window.copied === 'maker@example.org'); await p.tab('learn'); await p.press('Talk to Harsh'); await p.wait(() => document.activeElement?.closest('#contact') && document.querySelector('#contact').getBoundingClientRect().top < 60);
  await p.run(() => { document.querySelector('#contact-help').open = true; }); assert.deepEqual(await p.run(() => [...document.querySelectorAll('#contact-help a')].map((a) => a.getAttribute('href'))), ['tel:112', 'tel:14416']);
});
check('without an address nothing about contact is shown', async ({ start }) => {
  const p = await start(seed(), '#profile'); await withAddress(p, ''); assert.equal(await p.run(() => !!document.querySelector('#contact')), false); await p.tab('learn'); assert.doesNotMatch(await p.text(), /Talk to Harsh/);
});
