import assert from 'node:assert/strict';
import { sleep } from './driver.mjs';
import { check, habit, seed, today } from './setup.mjs';

/** Moves the page's own clock, so an hour passes in a moment. */
const CLOCK = 'const real = Date.now.bind(Date), RealDate = Date; let ahead = Number(sessionStorage.ahead ?? 0); window.skip = (ms) => { ahead += ms; sessionStorage.ahead = ahead; }; Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [real() + ahead])); } static now() { return real() + ahead; } };';
const MIN = 60_000, skip = (p, ms) => p.run((n) => window.skip(n), ms), closed = (p) => p.wait(() => !document.querySelector('#sheet').open);
const profile = { goal: 'muscle', experience: 'beginner', place: 'home', injuries: [], equipment: [], daysPerWeek: 3, age: 25, height: 175, weight: 70 };
const goal = { id: 'g1', name: 'Learn guitar', focus: 'mind', start: '2026-01-01', due: null, minutes: 20, stages: [{ id: 's1', name: 'First chord', done: null }], closed: null };

check('timer: study with a break, pause, reload, finish by hand, correct it, delete it', async ({ start }) => {
  const p = await start(seed({ goals: [goal] }), '#goals', { before: CLOCK });
  await p.click('[data-do="sessionStart"][data-goal="g1"]'); await p.run(() => { const f = document.querySelector('#sheet form'); f.elements.rounds.value = '2'; f.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.match(await p.run(() => document.querySelector('[data-plan]').textContent), /2 times 45 minutes with 10-minute breaks\. 1 h 40 min in all/); await p.submit(); await p.wait(() => document.querySelector('#main').dataset.tab === 'timer');
  await skip(p, 46 * MIN); await p.wait(() => /Break/.test(document.querySelector('#session h2').textContent)); await p.click('[data-do="sessionSkip"]'); await p.wait(() => /round 2 of 2/.test(document.querySelector('#session').textContent));
  await skip(p, 5 * MIN); await p.click('[data-do="sessionPause"]'); await skip(p, 300 * MIN); await p.reload(); await p.wait(() => /paused/.test(document.querySelector('#session').textContent)); assert.match(await p.text(), /39:\d\d|40:00/);
  await p.tab('today'); assert.match(await p.run(() => document.querySelector('#running').textContent), /is paused/); await p.tab('timer');
  await p.click('[data-do="sessionResume"]'); await p.click('[data-do="sessionFinish"]'); await p.wait(() => document.querySelector('#sheet [name=minutes]')?.value === '50'); await p.fill({ minutes: '48' }); await p.submit(); await closed(p);
  const [s] = (await p.saved()).sessions; assert.equal(s.minutes, 48); assert.equal(s.goalId, 'g1'); assert.equal(s.planned, 90); assert.match(await p.run(() => document.querySelector('#main .list').textContent), /48 min.*of 1 h 30 min/); assert.equal((await p.saved()).ledger.length, 0, 'time earns no XP');
  await p.tab('goals'); assert.match(await p.text(), /48 min in 1 session/); await p.tab('timer');
  await p.click('[data-do="sessionEdit"]'); await p.fill({ minutes: '0' }); await p.submit(); await p.wait(() => /whole minutes/.test(document.querySelector('#sheet .error').textContent)); await p.fill({ minutes: '45' }); await p.submit(); await closed(p); assert.equal((await p.saved()).sessions[0].minutes, 45);
  await p.click('[data-do="sessionEdit"]'); await p.click('#sheet [data-remove]'); await p.wait(() => JSON.parse(localStorage.kept).sessions.length === 0); await p.press('Undo'); await p.wait(() => JSON.parse(localStorage.kept).sessions.length === 1);
});
check('timer: a finished or forgotten session waits for an answer, and distances are typed', async ({ start }) => {
  const p = await start(seed(), '#timer', { before: CLOCK });
  await p.click('[data-kind="run"]'); await p.submit(); await p.wait(() => document.querySelector('[data-session-clock]')); await p.click('[data-do="sessionFinish"]'); await p.wait(() => /Less than a minute/.test(document.querySelector('#sheet').textContent)); await p.click('#sheet [data-close]');
  await skip(p, 30 * MIN); await p.click('[data-do="sessionFinish"]'); await p.fill({ distance: '5,x' }); await p.submit(); await p.wait(() => /like 5 or 5.2/.test(document.querySelector('#sheet .error').textContent)); await p.fill({ distance: '5,2' }); await p.submit(); await closed(p);
  assert.equal((await p.saved()).sessions[0].distance, 5200); assert.match(await p.text(), /5\.2 km, 5:4\d per km/); assert.match(await p.text(), /doesn't use GPS/);
  await p.click('[data-kind="yoga"]'); await p.run(() => { document.querySelector('#sheet form').elements.time.value = '15'; }); await p.submit(); await p.wait(() => document.querySelector('[data-session-clock]')); await skip(p, 600 * MIN); await p.reload(); await p.wait(() => /Time's up/.test(document.querySelector('#session').textContent));
  assert.equal((await p.saved()).sessions.length, 1, 'nothing is saved by time alone'); await p.click('[data-do="sessionDrop"]'); await p.wait(() => !document.querySelector('#session')); assert.equal((await p.saved()).sessions.length, 1);
});
check('quest timer: running out asks first, and only a yes counts', async ({ start }) => {
  const read = habit('r', 'Read', { type: 'reading', target: 10 }), p = await start(seed({ quests: [read] }), '', { before: CLOCK }), row = '[data-q="r"]';
  await p.click(`${row} [data-do="timerStart"]`); await skip(p, 11 * MIN); await p.wait(() => document.querySelector('[data-q="r"] [data-do="timerDrop"]')?.textContent === "Don't count"); await sleep(1500);
  assert.deepEqual((await p.saved()).completions.r ?? {}, {}); await p.click(`${row} [data-do="timerDrop"]`); await p.wait(() => JSON.parse(localStorage.kept).timer === null); assert.deepEqual((await p.saved()).completions.r ?? {}, {});
  await p.click(`${row} [data-do="timerStart"]`); await skip(p, 60 * MIN); await p.wait(() => document.querySelector('[data-q="r"] .accent')?.textContent === 'Count it'); await p.click(`${row} [data-do="timerStop"]`); await p.wait(() => Object.values(JSON.parse(localStorage.kept).completions.r)[0]?.minutes === 10);
});
check('workout: total time, rest that can be skipped or extended, holds, pause, reload, and minutes in the log', async ({ start }) => {
  const p0 = await start(seed({ profile }), '#train', { before: CLOCK });
  await p0.click('[data-do="startWorkout"]'); await p0.wait(() => document.querySelector('#workbar')); const real = (await p0.saved()).workout.plan;
  const id = real[0].exerciseId, log = async (x, reps) => { await p0.run((i, r) => { const f = document.querySelector(`[data-log="${i}"]`); f.elements.reps.value = r; f.requestSubmit(); }, x, reps); };
  await skip(p0, 5 * MIN); await p0.wait(() => /^5:0/.test(document.querySelector('[data-work-clock]').textContent)); await log(id, 10); await p0.wait(() => document.querySelector('[data-rest]'));
  const before = (await p0.saved()).workout.rest.ms; await p0.click('[data-do="restMore"]'); assert.equal((await p0.saved()).workout.rest.ms, before + 30_000); await p0.reload(); await p0.wait(() => document.querySelector('[data-rest]')); await p0.click('[data-do="restSkip"]'); await p0.wait(() => !document.querySelector('[data-rest]'));
  await log(id, 10); await skip(p0, before + 1000); await p0.wait(() => !document.querySelector('[data-rest]') && /Rest over/.test(document.querySelector('#toast').textContent));
  await p0.click('[data-do="workPause"]'); await skip(p0, 200 * MIN); await p0.wait(() => /paused/.test(document.querySelector('#workbar').textContent)); await p0.click('[data-do="workResume"]');
  const total = real.reduce((t, x) => t + x.sets, 0); assert.equal(await p0.run(() => document.querySelector('[data-do="finishWorkout"]').disabled), true, 'too few sets');
  for (const x of real) for (let i = 0; i < x.sets && (await p0.saved()).workout.sets.length < Math.ceil(total / 2); i++) await log(x.exerciseId, 8);
  assert.equal(await p0.run(() => document.querySelectorAll('[aria-current="step"]').length), 1); await p0.click('[data-do="finishWorkout"]'); await p0.wait(() => JSON.parse(localStorage.kept).workout === null);
  const [done] = (await p0.saved()).workoutLogs; assert.ok(done.minutes >= 5 && done.minutes < 15, `paused time is left out: ${done.minutes}`);
});
check('workout: a hold is timed into the form, and new pain changes the open workout', async ({ start }) => {
  const w = { day: today(), title: 'Core', plan: [{ exerciseId: 'front_plank', sets: 2, reps: '20-40 sec', rest: 60 }, { exerciseId: 'bodyweight_squat', sets: 2, reps: '10', rest: 60 }], sets: [], swaps: [] }, p = await start(seed({ profile, workout: w }), '#train', { before: CLOCK });
  await p.wait(() => document.querySelector('#workbar')); await p.click('[data-do="holdStart"]'); await skip(p, 33_000); await p.click('[data-do="holdStop"]'); await p.wait(() => /^3[34]$/.test(document.querySelector('[name=reps]').value));
  await p.run(() => { localStorage.kept = JSON.stringify({ ...JSON.parse(localStorage.kept), profile: { ...JSON.parse(localStorage.kept).profile, injuries: ['knee'] } }); }); await p.reload(); await p.wait(() => document.querySelector('#swaps')); assert.equal(await p.run(() => !!document.querySelector('[data-log="bodyweight_squat"]')), false);
});
check('notifications: asked for only when switched on, and they never say what the timer was for', async ({ start }) => {
  const p = await start(seed(), '#profile', { before: 'window.asked = 0; window.shown = []; window.Notification = class { static permission = "default"; static async requestPermission() { window.asked++; Notification.permission = window.answer ?? "denied"; return Notification.permission; } };' + CLOCK });
  assert.equal(await p.run(() => window.asked), 0); await p.click('[data-setting="notify"]'); await p.wait(() => window.asked === 1 && !document.querySelector('[data-setting="notify"]').checked); assert.equal((await p.saved()).settings.notify, false);
  await p.run(() => { window.answer = 'granted'; ServiceWorkerRegistration.prototype.showNotification = async (t, o) => { window.shown.push(`${t} ${o.body}`); }; }); await p.click('[data-setting="notify"]'); await p.wait(() => JSON.parse(localStorage.kept).settings.notify);
  await p.wait(() => navigator.serviceWorker.getRegistration().then((r) => !!r)); await p.tab('timer'); await p.click('[data-kind="study"]'); await p.fill({ title: 'My secret plan' }); await p.submit(); await p.wait(() => document.querySelector('[data-session-clock]')); await sleep(1200);
  await p.run(() => { Object.defineProperty(document, 'hidden', { value: true }); window.skip(46 * 60_000); }); await p.wait(() => window.shown.length === 1); assert.doesNotMatch(await p.run(() => window.shown[0]), /secret/i);
});
