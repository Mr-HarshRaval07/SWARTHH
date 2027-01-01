import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { check, seed } from './setup.mjs';

const says = (p, selector, pattern) => p.wait((s, w) => new RegExp(w).test(document.querySelector(s)?.innerText ?? ''), selector, pattern);
/** Nothing is really copied or opened. */
const fake = (works) => `Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { ${works ? 'window.copied = t;' : "throw new Error('no');"} } } });`;
const LINKEDIN = 'https://www.linkedin.com/in/harsh-raval07/';

check('Talk to Harsh: say hello, report a problem, suggest an idea, with help numbers next to it', async ({ start }) => {
  const p = await start(seed(), '#profile', { before: fake(true) }), version = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version;
  assert.deepEqual(await p.run(() => { const a = document.querySelector('#contact a.btn.accent'); return [a.href, a.target, a.rel]; }), [LINKEDIN, '_blank', 'noopener noreferrer']);
  await p.press('Report a problem'); assert.match(await p.run(() => document.querySelector('#sheet textarea').value), new RegExp(`What happened[\\s\\S]*Version ${version.replaceAll('.', '\\.')}, (Windows|Mac|Linux)[^,]*, browser$`));
  await p.fill({ words: 'The timer <b>stopped</b>' }); await p.submit(); await says(p, '#sheet', 'Now open LinkedIn'); assert.deepEqual(await p.run(() => { const a = document.activeElement; return [window.copied, a.href, a.target, a.innerText]; }), ['The timer <b>stopped</b>', LINKEDIN, '_blank', 'Open LinkedIn']); await p.run(() => document.querySelector('#sheet').close());
  await p.press('Suggest an idea'); assert.match(await p.run(() => document.querySelector('#sheet textarea').value), /I have an idea/); assert.doesNotMatch(await p.run(() => document.querySelector('#sheet textarea').value), /Version|Windows/); await p.run(() => document.querySelector('#sheet').close());
  await p.run(() => { document.querySelector('#contact-help').open = true; }); assert.deepEqual(await p.run(() => [...document.querySelectorAll('#contact-help a')].map((a) => a.getAttribute('href'))), ['tel:112', 'tel:14416']);
});
check('Talk to Harsh: when copying is blocked, the message stays and LinkedIn is one tap away', async ({ start }) => {
  const p = await start(seed(), '#profile', { before: fake(false) }); await p.press('Report a problem'); await p.submit(); await says(p, '#sheet .error', 'copy it yourself');
  assert.deepEqual(await p.run(() => [document.querySelector('#sheet').open, document.querySelector('#sheet p a').href]), [true, LINKEDIN]);
});
