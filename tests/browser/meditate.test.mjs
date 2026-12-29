import assert from 'node:assert/strict';
import { check, habit, seed, today } from './setup.mjs';

const CLOCK = 'const real = Date.now.bind(Date), RealDate = Date; let ahead = Number(sessionStorage.ahead ?? 0); window.skip = (ms) => { ahead += ms; sessionStorage.ahead = ahead; }; Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [real() + ahead])); } static now() { return real() + ahead; } }; const Real = window.AudioContext; window.made = 0; window.AudioContext = class extends Real { constructor(...a) { super(...a); window.made++; } };';
const MIN = 60_000, sessionText = (p) => p.run(() => document.querySelector('#session')?.textContent ?? ''), closed = (p) => p.wait(() => !document.querySelector('#sheet').open);

check('sounds: all nine are made on the device, are audible, never distort and repeat without a click', async ({ start }) => {
  const p = await start(seed());
  const all = await p.run(async () => {
    const { SOUND_IDS, render } = await import('./js/audio/ambient.js'), out = {};
    for (const id of SOUND_IDS) { const b = await render(id), d = b.getChannelData(0); let peak = 0, sum = 0, bad = 0, step = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); sum += v * v; if (i) step = Math.max(step, Math.abs(v - d[i - 1])); } out[id] = { peak, loud: Math.sqrt(sum / d.length), bad, seam: Math.abs(d[0] - d.at(-1)), step, seconds: b.duration }; }
    return out;
  });
  assert.deepEqual(Object.keys(all).sort(), ['breath', 'drift', 'fire', 'forest', 'night', 'ocean', 'rain', 'stream', 'wind']);
  for (const [id, s] of Object.entries(all)) { assert.equal(s.bad, 0, id); assert.ok(s.peak <= 0.96, `${id} peak ${s.peak}`); assert.ok(s.loud > 0.02 && s.loud < 0.2, `${id} loudness ${s.loud}`); assert.ok(s.seam <= s.step * 1.01, `${id} seam ${s.seam} against ${s.step}`); assert.ok(s.seconds >= 18); }
});
check('sound: off at first, plays only after a tap, changes, stops everywhere, and never starts by itself after a reload', async ({ start }) => {
  const p = await start(seed(), '#meditate', { before: CLOCK }); assert.equal(await p.run(() => window.made), 0); assert.equal((await p.saved()).settings.sound, null);
  await p.run(() => { const s = document.querySelector('[data-sound-pick]'); s.value = 'ocean'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.wait(() => JSON.parse(localStorage.kept).settings.sound === 'ocean'); assert.equal(await p.run(() => window.made), 0, 'choosing is not playing');
  await p.click('[data-do="soundPlay"]'); await p.wait(() => document.querySelector('.topbar [data-do="soundStop"]')); await p.tab('money'); await p.click('.topbar [data-do="soundStop"]'); await p.wait(() => !document.querySelector('[data-do="soundStop"]'));
  await p.tab('meditate'); await p.click('[data-do="soundPlay"]'); await p.wait(() => document.querySelector('.topbar [data-do="soundStop"]')); await p.run(() => { const v = document.querySelector('#volume'); v.value = 20; v.dispatchEvent(new Event('input', { bubbles: true })); v.dispatchEvent(new Event('change', { bubbles: true })); }); await p.wait(() => JSON.parse(localStorage.kept).settings.volume === 20);
  await p.reload(); assert.equal(await p.run(() => window.made), 0); assert.equal(await p.run(() => document.querySelector('[data-sound-pick]').value), 'ocean'); assert.equal(await p.run(() => document.querySelector('#volume').value), '20');
});
check('meditation: choose, breathe, pause, reload, finish, and count for the quest only once', async ({ start }) => {
  const p = await start(seed({ quests: [habit('m', 'Sit', { type: 'meditation', target: 10 })], life: [{ id: 'pl', kind: 'place', text: 'The lake' }] }), '#meditate', { before: CLOCK });
  await p.click('[name="calm-kind"][value="stress"]'); await p.click('[name="calm-minutes"][value="10"]'); await p.run(() => { const s = document.querySelector('[data-calm="place"]'); s.value = 'pl'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.click('[data-do="meditateStart"]');
  await p.wait(() => document.querySelector('.orb')); assert.match(await sessionText(p), /Everyday stress.*Picture this place: The lake/s); await p.wait(() => /Breathe out/.test(document.querySelector('[data-breath]').textContent));
  await p.run((n) => window.skip(n), 4 * MIN); await p.click('[data-do="sessionPause"]'); await p.run((n) => window.skip(n), 90 * MIN); await p.reload(); await p.wait(() => /paused/.test(document.querySelector('#session').textContent)); assert.match(await sessionText(p), /[56]:\d\d/);
  await p.click('[data-do="sessionResume"]'); await p.run((n) => window.skip(n), 7 * MIN); await p.wait(() => /Your time is up/.test(document.querySelector('#session').textContent)); assert.equal((await p.saved()).sessions.length, 0);
  await p.click('[data-do="sessionFinish"]'); await p.submit(); await closed(p); const s = await p.saved(); assert.equal(s.completions.m[today()].minutes, 10); assert.equal(s.sessions.length, 1); assert.equal(s.sessions[0].questId, 'm'); await p.reload(); assert.equal((await p.saved()).completions.m[today()].minutes, 10);
});
check('meditation: another length, stopping early without blame, and one session at a time', async ({ start }) => {
  const p = await start(seed(), '#meditate', { before: CLOCK }); await p.click('[name="calm-minutes"][value="own"]'); await p.wait(() => document.querySelector('#calm-own')); await p.click('[data-do="meditateStart"]'); await p.wait(() => /from 1 to 180/.test(document.querySelector('#toast').textContent));
  await p.run(() => { document.querySelector('#calm-own').value = '42'; }); await p.click('[data-do="meditateStart"]'); await p.wait(() => /4[12]:\d\d/.test(document.querySelector('[data-session-clock]')?.textContent)); assert.match(await sessionText(p), /Stopping early is fine/);
  await p.tab('timer'); assert.equal(await p.run(() => document.querySelectorAll('[data-do="sessionStart"]').length), 0); await p.tab('meditate'); await p.run((n) => window.skip(n), 3 * MIN); await p.click('[data-do="sessionFinish"]'); await p.wait(() => document.querySelector('#sheet [name=minutes]').value === '3'); assert.equal(await p.run(() => !!document.querySelector('#sheet [name=count]')), false); await p.submit(); await closed(p); assert.equal((await p.saved()).sessions[0].minutes, 3); assert.equal((await p.saved()).ledger.length, 0);
});
check('meditation: one that ended while the page was left alone is saved for the day it ended', async ({ start }) => {
  const p = await start(seed({ quests: [habit('m', 'Sit', { type: 'meditation', target: 5 })] }), '#meditate', { before: CLOCK }), day = await p.run(() => { const d = new Date(Date.now() + 300_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await p.click('[name="calm-minutes"][value="5"]'); await p.click('[data-do="meditateStart"]'); await p.wait(() => document.querySelector('.orb')); await p.run((n) => window.skip(n), 24 * 60 * MIN);
  await p.wait(() => /Your time is up/.test(document.querySelector('#session').textContent)); await p.click('[data-do="sessionFinish"]'); await p.submit(); await closed(p);
  const s = await p.saved(); assert.equal(s.sessions[0].day, day); assert.equal(s.completions.m[day].minutes, 5); assert.ok(s.ledger.some((e) => e.day === day && e.source === 'meditation'));
});
