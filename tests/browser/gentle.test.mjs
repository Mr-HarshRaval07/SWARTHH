import assert from 'node:assert/strict';
import { addDays, check, habit, seed, today } from './setup.mjs';

/** Makes the page believe it is this hour. Time still runs. */
const at = (hour) => `const Real = Date, t = new Real(); t.setHours(${hour}, 15, 0, 0); const off = t - Real.now(); window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };`;
const says = (p, selector, pattern) => p.wait((s, w) => new RegExp(w).test(document.querySelector(s)?.innerText ?? ''), selector, pattern);
const ago = (n) => addDays(today(), -n), kept = (from, to) => { const out = {}; for (let n = from; n >= to; n--) out[ago(n)] = { done: true }; return out; };
const read = (extra = {}) => habit('r', 'Read', { type: 'reading', target: 20, ...extra });
const NOON = { before: at(12) };

check('a break: take it, do one anyway, change it, end it, and the streak is still there', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch', { reminder: '08:00' })], completions: { a: kept(20, 1) } }), '', NOON);
  await p.press('Take a break'); await p.submit(); await says(p, '#break', "You're on a break[\\s\\S]*until you end it"); assert.deepEqual((await p.saved()).pauses.map((x) => [x.from, x.to]), [[today(), null]]);
  assert.equal(await p.run(() => document.querySelectorAll('.stack [data-k="ta"]:not(#anyway *)').length), 0); assert.doesNotMatch(await p.run(() => document.querySelector('#main').innerText), /Still open|is waiting for you\.|Surprise quest|three recorded days/);
  await p.run(() => { document.querySelector('#anyway').open = true; }); await p.click('#anyway [data-do="tick"]'); await p.wait(() => JSON.parse(localStorage.kept).completions.a && Object.keys(JSON.parse(localStorage.kept).completions.a).length === 21);
  await p.press('Change the dates'); await p.fill({ to: addDays(today(), 2) }); await p.submit(); await says(p, '#break', 'The last day is'); await p.tab('quests'); await says(p, '#break', "You're on a break"); await says(p, '#main', '21 in a row');
  await p.press('End the break'); await p.wait(() => !JSON.parse(localStorage.kept).pauses.length); await says(p, '#break', 'Days off');
});
check('a break for days in the past saves the streak, and wrong dates are explained', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch')], completions: { a: kept(20, 6) } }), '#quests', NOON); await says(p, '#main', 'Ready to start again\\. Your best is 15\\.');
  await p.press('Take a break'); await p.fill({ from: ago(5), to: ago(6) }); await p.submit(); await says(p, '#sheet', "can't be before the first day"); await p.fill({ from: ago(40), to: '' }); await p.submit(); await says(p, '#sheet', 'Choose a first day from');
  await p.fill({ from: ago(5), to: ago(1) }); await p.submit(); await says(p, '#main', '15 in a row'); assert.ok(await p.run(() => document.querySelectorAll('.tick.off').length) > 0); await p.press('Undo'); await says(p, '#main', 'Ready to start again');
});
check('a planned break can be seen, changed and deleted', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch')] }), '#quests', NOON); await p.press('Take a break'); await p.fill({ from: addDays(today(), 3), to: addDays(today(), 5) }); await p.submit(); await says(p, '#break', 'A break is planned from');
  await p.tab('today'); await p.wait(() => document.querySelector('[data-k="ta"]') && !document.querySelector('#break')); await p.tab('quests'); await p.press('Change the dates'); await p.press('Delete this break'); await says(p, '#break', 'Ill, travelling'); assert.deepEqual((await p.saved()).pauses, []);
});
check('an easy day makes the goals smaller, counts what was done, and can be taken back', async ({ start }) => {
  const p = await start(seed({ quests: [read(), habit('w', 'Workout', { type: 'workout' }), habit('water', 'Water', { type: 'count', target: 8, unit: 'glasses' })], completions: { r: { [today()]: { minutes: 6, done: false } } } }), '', NOON);
  await says(p, '[data-q="r"]', 'of 20 min'); await p.press("I'm low today"); await says(p, '#easy-day', 'Easy day'); await p.wait(() => JSON.parse(localStorage.kept).completions.r && Object.values(JSON.parse(localStorage.kept).completions.r)[0].done === true); await says(p, '[data-q="water"]', '0/8');
  await p.press('I moved a little'); await p.wait(() => Object.values(JSON.parse(localStorage.kept).completions.w ?? {})[0]?.done === true); assert.equal((await p.saved()).ledger.filter((e) => e.source === 'workout').reduce((t, e) => t + e.xp, 0), 0, 'only a real workout earns XP');
  await p.press('Back to normal'); await p.wait(() => !document.querySelector('#easy-day')); await says(p, '[data-q="r"]', 'of 20 min'); assert.equal(Object.values((await p.saved()).completions.r)[0].minutes, 6);
});
check('the timer on an easy day is short, and the day can not change while it runs', async ({ start }) => {
  const p = await start(seed({ quests: [read()], easy: { [today()]: true } }), '', NOON); await p.click('[data-q="r"] [data-do="timerStart"]'); await says(p, '#clock', '(5:00|4:5\\d)'); await p.press('Hide');
  await p.press('Back to normal'); await says(p, '#toast', 'Finish or cancel'); assert.equal(Object.keys((await p.saved()).easy).length, 1);
});
check('kinder words: a late quest is still open, and streaks can be hidden everywhere', async ({ start }) => {
  const p = await start(seed({ quests: [habit('a', 'Stretch', { reminder: '08:00' }), habit('b', 'New one')], completions: { a: kept(20, 1) } }), '', NOON); await says(p, '[data-k="ta"]', 'Still open, planned for 08:00'); assert.doesNotMatch(await p.text(), /overdue|due since/i);
  await p.tab('quests'); await says(p, '#main', '20 in a row'); await says(p, '#main', 'Ready when you are'); await p.tab('profile'); await p.click('[data-setting="hideStreaks"]'); await p.wait(() => JSON.parse(localStorage.kept).settings.hideStreaks);
  for (const s of ['today', 'quests', 'profile']) { await p.tab(s); assert.doesNotMatch(await p.run(() => document.querySelector('#main').innerText.replace(/Hide streaks/, '')), /in a row|shield|Ready to start again|streak/i, s); }
});
check('clear my mind: lines become to-dos for tomorrow, then breathing or sleep, and it can be undone', async ({ start }) => {
  const p = await start(seed(), '', { before: at(22) }); await says(p, '#evening', 'Write down what is waiting'); await p.press('Write it down'); await p.press('Put it on my list'); await says(p, '#stage', 'Write at least one thing');
  const type = (text) => p.run((t) => { const b = document.querySelector('#stage textarea'); b.value = t; b.dispatchEvent(new Event('input', { bubbles: true })); }, text);
  await type('- Email <b>sir</b>\n2. Pack the ID card'); await p.press('Close'); await p.press('Write it down'); assert.match(await p.run(() => document.querySelector('#stage textarea').value), /Pack the ID card/, 'the draft is kept');
  await p.press('Put it on my list'); await says(p, '#stage', 'All 2 are written down'); assert.match(await p.run(() => document.querySelector('#toast').innerText), /2 things written down/); await p.wait(() => document.querySelector('#toast').getBoundingClientRect().bottom < document.querySelector('[data-breathe]').getBoundingClientRect().top); assert.deepEqual((await p.saved()).todos.map((t) => [t.text, t.day, t.done]), [['Email <b>sir</b>', addDays(today(), 1), null], ['Pack the ID card', addDays(today(), 1), null]]);
  await p.press('Breathe slowly'); await p.wait(() => document.querySelector('#stage').open && document.querySelector('#stage .breath')); await p.click('#stage [data-close]'); await says(p, '#stage', 'Everything can wait'); await p.press("I'm ready to sleep"); await p.wait(() => !document.querySelector('#stage').open); await says(p, '#evening', '2 things written down');
  await p.press('Add more'); await p.run(() => { document.querySelector('#stage textarea').value = 'Third'; document.querySelector('#stage textarea').dispatchEvent(new Event('input')); }); await p.press('Put it on my list'); await p.wait(() => JSON.parse(localStorage.kept).todos.length === 3); await p.press('Undo'); await p.wait(() => JSON.parse(localStorage.kept).todos.length === 2);
});
check('clear my mind: after midnight it is for the same date, rain stops with the page, and danger words show help', async ({ start }) => {
  const p = await start(seed(), '#reset', { before: at(1) }); await p.press('Clear my mind'); await says(p, '#stage', 'after you sleep'); assert.equal(await p.run(() => document.querySelector('#urgent').hidden), true);
  const type = (text) => p.run((t) => { const b = document.querySelector('#stage textarea'); b.value = t; b.dispatchEvent(new Event('input', { bubbles: true })); }, text);
  await type('I want to kill myself'); await p.wait(() => !document.querySelector('#urgent').hidden); await type('Call home'); await p.wait(() => document.querySelector('#urgent').hidden); await p.press('Put it on my list'); await says(p, '#stage', 'It is written down'); assert.equal((await p.saved()).todos[0].day, today());
  await p.press('Listen to rain'); await says(p, '#stage', 'close your eyes'); await p.press("I'm ready to sleep"); await p.wait(() => !document.querySelector('#stage').open); await says(p, '#toast', 'Sleep well');
});
check('the evening card stays away during the day, and Make my day better can offer a smaller day', async ({ start }) => {
  const p = await start(seed({ quests: [read()] }), '', NOON); assert.equal(await p.run(() => !!document.querySelector('#evening')), false); await p.click('[data-do="better"]');
  await p.press('Tired'); for (let i = 0; i < 6 && !(await p.run(() => /Make today smaller/.test(document.querySelector('#stage').innerText))); i++) await p.run(() => { [...document.querySelectorAll('#stage button')].find((b) => /something else|another/i.test(b.innerText))?.click(); });
  await says(p, '#stage', 'Make today smaller'); await p.press('Make it smaller'); await says(p, '#easy-day', 'Easy day'); await says(p, '[data-q="r"]', 'of 5 min');
});
