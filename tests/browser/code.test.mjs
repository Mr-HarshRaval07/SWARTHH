import assert from 'node:assert/strict';
import { check, seed, today } from './setup.mjs';

const search = (p, text) => p.run((v) => { const i = document.querySelector('#code-search'); i.focus(); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, text);
const every = async (p) => { await p.click('[name="code-show"][value="all"]'); await p.wait(() => document.querySelectorAll('#code-list .item').length === 39); };
const items = (p) => p.run(() => document.querySelectorAll('#code-list .item').length);
check('daily code: search, filter, favourite, read, quiz and continue reading', async ({ start }) => {
  const p = await start(seed(), '#code'); await p.wait(() => document.querySelector('#code-today')); assert.equal(await items(p), 0, 'no long list until someone asks for it');
  const first = await p.run(() => document.querySelector('#code-today h2').innerText); await p.click('[data-do="codeNext"]'); await p.wait((t) => document.querySelector('#code-today h2').innerText !== t, first); await every(p);
  await search(p, 'waiter'); await p.wait(() => document.querySelectorAll('#code-list .item').length < 5); assert.match(await p.run(() => document.querySelector('#code-count').textContent), /lesson/);
  await p.click('[data-do="codeFave"][data-id="waiter-kindness"]'); await p.wait(() => document.querySelector('[data-id="waiter-kindness"]').getAttribute('aria-pressed') === 'true'); assert.ok(await items(p) < 5, 'the search stays after a redraw');
  await search(p, ''); await p.click('[name="code-show"][value="pick"]'); await p.wait(() => !document.querySelector('#code-home').hidden); await p.click('[name="code-show"][value="faves"]'); await p.wait(() => document.querySelectorAll('#code-list .item').length === 1);
  await p.click('#code-list a'); await p.wait(() => document.querySelector('.reading h1')); await p.wait(() => document.activeElement.tagName === 'H1');
  await p.click('#quiz .option'); await p.wait(() => document.querySelector('#code-because').textContent.length > 5); assert.equal(await p.run(() => document.querySelectorAll('#quiz .best').length), 1);
  await p.run(() => { location.hash = 'code'; }); await p.wait(() => document.querySelector('#code-search')); await p.click('[name="code-show"][value="pick"]'); await p.wait(() => document.querySelector('#code-last')); assert.match(await p.run(() => document.querySelector('#code-last').textContent), /Watch how you treat/);
  await p.click('#code-last'); await p.wait(() => document.querySelector('[data-do="codeRead"]')); await p.click('[data-do="codeRead"]'); await p.wait(() => JSON.parse(localStorage.kept).code.done['waiter-kindness']);
  const s = await p.saved(); assert.equal(s.code.done['waiter-kindness'], today()); assert.equal(s.ledger.length, 0); await p.reload(); await p.wait(() => /Mark as not read/.test(document.querySelector('main').textContent));
  await p.run(() => { location.hash = 'code/path-gentleman'; }); await p.wait(() => /1 of 8 read/.test(document.querySelector('main').textContent)); await p.run(() => { location.hash = 'code/in-outdoor'; }); await p.wait(() => document.querySelector('h1').innerText === 'Outdoor' && document.querySelectorAll('li.item').length === 8); await p.run(() => { location.hash = 'code/nonsense'; }); await p.wait(() => document.querySelector('#code-search')); await p.run(() => { location.hash = 'code/%'; }); await p.wait(() => document.querySelector('#code-search'));
});
check('daily code: the number of matches survives a redraw', async ({ start }) => {
  const p = await start(seed(), '#code'); await p.wait(() => document.querySelector('#code-search')); await search(p, 'waiter'); await p.wait(() => document.querySelectorAll('#code-list .item').length > 0);
  await p.call('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await p.wait(() => /You're offline/.test(document.querySelector('#main').innerText));
  const shown = await items(p); assert.ok(shown > 0 && shown < 5); assert.match(await p.run(() => document.querySelector('#code-count').textContent), new RegExp(`^${shown} lesson`));
});
check('daily code: one lesson a day only when switched on, on its page and on Today', async ({ start }) => {
  const p = await start(seed()); assert.doesNotMatch(await p.run(() => document.querySelector('main').textContent), /Read: /);
  await p.tab('code'); await p.wait(() => document.querySelector('[data-k="code-daily"]')); await p.click('[data-k="code-daily"]'); await p.wait(() => document.querySelector('#code-today'));
  await p.tab('today'); await p.reload(); await p.wait(() => /Read: /.test(document.querySelector('main').textContent)); await p.click('#mind [data-do="go"], #mind-more [data-do="go"]'); await p.wait(() => document.querySelector('.reading h1'));
});
