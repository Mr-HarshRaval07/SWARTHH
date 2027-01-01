import assert from 'node:assert/strict';
import { addDays, check, seed, today } from './setup.mjs';

const says = (p, selector, pattern) => p.wait((s, w) => new RegExp(w).test(document.querySelector(s)?.innerText ?? ''), selector, pattern);
/** Keeps what would have been shared or copied, so nothing leaves the test. */
const fake = (share) => `Object.defineProperty(navigator, 'share', { configurable: true, value: ${share ? 'async (x) => { window.shared = x.text; }' : 'undefined'} }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.copied = t; } } });`;
const going = (done = {}, extra = {}) => ({ id: 'c', kind: 'read', name: '', days: 3, from: addDays(today(), -5), done, ended: null, ...extra });

check('a challenge: start it, tick it on Today, undo, stop', async ({ start }) => {
  const p = await start(seed(), '#quests'); await p.click('#to-challenges a'); await p.wait(() => document.querySelector('h1').innerText === 'Challenges');
  await p.click('#pick [data-kind="talk"]'); await p.submit(); await says(p, '#my-challenges', '0 of 7 days'); await says(p, '#pick', 'Going on');
  await p.tab('today'); await p.click('#challenge-today [data-do="challengeTick"]'); await says(p, '#challenge-today', '1 of 7 days'); await says(p, '#toast', '\\+10 XP'); await says(p, '#wins', '1 challenge done for today');
  await p.press('Undo'); await says(p, '#challenge-today', '0 of 7 days'); await p.click('#challenge-today a'); await p.press('Stop'); await p.wait(() => !document.querySelector('#my-challenges')); assert.deepEqual((await p.saved()).challenges, []);
});
check('the last day is celebrated, and a finished challenge moves to the earlier ones', async ({ start }) => {
  const p = await start(seed({ challenges: [going({ [addDays(today(), -3)]: true, [addDays(today(), -1)]: true }), going({ [addDays(today(), -4)]: true }, { id: 'old', kind: 'tidy', ended: addDays(today(), -2) })] }), '#challenges');
  await p.click('#my-challenges [data-do="challengeTick"]'); await says(p, '#celebrate', 'Challenge finished'); await says(p, '#my-challenges', 'Finished!'); await says(p, '#old-challenges', 'Earlier challenges \\(1\\)');
  await p.run(() => { document.querySelector('#old-challenges').open = true; }); await p.press('Remove'); await p.wait(() => JSON.parse(localStorage.kept).challenges.length === 1);
});
check('an invitation can be changed, copied, shared and sent with WhatsApp, and holds no progress', async ({ start }) => {
  const p = await start(seed({ challenges: [going({ [addDays(today(), -1)]: true })] }), '#challenges', { before: fake(false) }); await p.press('Invite a friend'); await p.fill({ words: 'Join me & read?' });
  const wa = await p.run(() => document.querySelector('[data-whatsapp]').href); assert.match(wa, /^https:\/\/wa\.me\/\?text=Join%20me%20%26%20read%3F%0Ahttp/); await p.submit(); await p.wait(() => window.copied); assert.match(await p.run(() => window.copied), /^Join me & read\?\nhttp:\/\/127\.0\.0\.1:\d+\/#challenges\/read-3$/);
  const q = await start(seed({ challenges: [going()] }), '#challenges', { before: fake(true) }); await q.press('Invite a friend'); await q.submit(); await q.wait(() => window.shared); assert.match(await q.run(() => window.shared), /3-day reading challenge[\s\S]*#challenges\/read-3$/);
});
check('on a computer Challenges is in the side menu, and on a phone the five tabs stay', async ({ start }) => {
  const seen = (p) => p.run(() => [...document.querySelectorAll('#tabs a')].filter((a) => a.getClientRects().length).map((a) => a.innerText.trim())); const p = await start(seed(), '#challenges', { width: 1280, height: 800 });
  assert.ok((await seen(p)).includes('Challenges')); assert.equal(await p.run(() => document.querySelector('#tabs [aria-current]').innerText.trim()), 'Challenges'); const q = await start(seed(), ''); assert.deepEqual(await seen(q), ['Today', 'Quests', 'Train', 'Money', 'RESET']);
});
check('a friend who is new opens the link, joins, and can go on from there', async ({ start }) => {
  const p = await start(null, '#challenges/move-7'); await says(p, '#invite', 'invited to a 7-day challenge[\\s\\S]*Move for 10 minutes[\\s\\S]*needs no account'); await p.press("I'm in"); await says(p, '#my-challenges', 'Move for 10 minutes'); assert.equal(await p.run(() => location.hash), '#challenges'); assert.equal(await p.run(() => !!document.querySelector('#invite')), false);
  await p.tab('today'); await says(p, '#challenge-today', 'Move for 10 minutes');
});
check('a strange invitation is harmless: text stays text, and a broken link is explained', async ({ start }) => {
  const evil = '<img src=x onerror=window.bad=1>', p = await start(seed(), `#challenges/own-7-${encodeURIComponent(evil)}`); await says(p, '#invite', '<img src=x'); await p.press("I'm in"); await says(p, '#my-challenges', '<img src=x'); assert.equal(await p.run(() => window.bad), undefined);
  await p.run(() => { location.hash = 'challenges/own-7-%'; }); await says(p, '#invite', "can't be read"); await p.run(() => { location.hash = 'challenges/own-7-%3Cimg%20src%3Dx%20onerror%3Dwindow.bad%3D1%3E'; }); await says(p, '#invite', 'already doing');
});
check('what was done today can not be removed by accident, and the keyboard never loses its place', async ({ start }) => {
  const p = await start(seed({ challenges: [going({ [today()]: true })] }), '#challenges'); const xp = async () => (await p.saved()).ledger.reduce((t, e) => t + e.xp, 0), had = await xp(); assert.equal(had, 10);
  await p.run(() => document.querySelector('[data-do="challengeStop"]').focus()); await p.press('Stop'); await says(p, '#old-challenges', 'Earlier challenges'); assert.equal(await p.run(() => document.activeElement.tagName), 'H1');
  assert.equal(await p.run(() => !!document.querySelector('[data-do="challengeDrop"]')), false); assert.equal(await xp(), had);
});
check('your own challenge needs a name, and on a break challenges stay out of the way', async ({ start }) => {
  const p = await start(seed(), '#challenges'); await p.click('#pick [data-kind="own"]'); await p.submit(); await says(p, '#sheet', 'Write what you want'); await p.fill({ name: 'Play guitar' }); await p.submit(); await says(p, '#my-challenges', 'Play guitar');
  const q = await start(seed({ challenges: [going()], pauses: [{ id: 'p', from: today(), to: null }] })); await q.wait(() => document.querySelector('#break')); assert.equal(await q.run(() => !!document.querySelector('#challenge-today')), false);
});
