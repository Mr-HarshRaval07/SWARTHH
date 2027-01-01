import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ALL, TODAY, done, expense, quest, state } from './helpers.mjs';
import { answer, outlooksFor, recommend } from '../site/js/mind/orchestrator.js';
import { weeklyReview } from '../site/js/mind/review.js';
import { forecastMonth } from '../site/js/domain/financeEngine.js';
import { bmi, recovery } from '../site/js/domain/healthEngine.js';
import { coach, goalView } from '../site/js/domain/goals.js';
import { streaks as allStreaks } from '../site/js/domain/streakEngine.js';
import { addDays } from '../site/js/domain/dates.js';
import { migrate } from '../site/js/storage/migrations.js';
import { VERSION, sanitize } from '../site/js/storage/schema.js';
import { ALL as RESET, EXERCISES, GAMES, SUPPORT, find, soundsUrgent, suggestions } from '../site/js/reset/content.js';
import { shown, stored, withUnit } from '../site/js/domain/units.js';
import { PROVIDERS, signIn } from '../site/js/auth/providers.js';
import { createOtpSimulator } from '../tools/otp-simulator.mjs';

const ask = (s, nowMinutes = 600, day = TODAY) => recommend({ state: s, today: day, nowMinutes, streaks: allStreaks(s, day), outlooks: outlooksFor(s, null, day, nowMinutes), forecast: forecastMonth(s, day), cash: (n) => `₹${n / 100}` });
const reading = (id, extra = {}) => quest(id, { type: 'reading', target: 20, ...extra });
const profile = { age: 30, height: 170, weight: 65, daysPerWeek: 3, goal: 'active', experience: 'beginner', place: 'home', injuries: [], equipment: [] };
const log = (day) => ({ id: `w${day}`, day, title: 'Full body', sets: [{ exerciseId: 'push_up', reps: 10, weight: 0 }] });

test('MIND: at most three suggestions, each with a reason, a time cost, a source and an action', () => {
  const s = state({ quests: ['a', 'b', 'c', 'd', 'e'].map((id) => quest(id)), expenses: [expense('x', TODAY, 100)], goals: [{ id: 'g', name: 'Exam', focus: 'mind', start: TODAY, due: null, minutes: 10, closed: null, stages: [{ id: 's', name: 'Start', done: null }] }] }), { items } = ask(s);
  assert.ok(items.length > 0 && items.length <= 3);
  for (const r of items) { assert.ok(r.title && r.why && r.from && r.action.label && r.action.do); assert.ok(Number.isFinite(r.minutes)); }
  assert.ok(items.some((r) => r.kind === 'goal'), 'one kind never fills every place'); assert.deepEqual(ask(state()).items, []);
});
test('MIND: an overdue reminder comes first, and the suggestions fit the time the user has', () => {
  const s = state({ quests: [reading('long', { target: 60 }), reading('due', { reminder: '08:00' })] }); s.person.minutes = 30;
  const { items } = ask(s); assert.equal(items[0].id, 'habit:due'); assert.ok(items.reduce((t, r) => t + r.minutes, 0) <= 30); assert.equal(items[1].short, 60);
});
test('MIND: "Not today" lasts a day, "This is wrong" lasts two weeks, and a chosen time is used', () => {
  let s = state({ quests: [quest('a')] }, '2026-12-01');
  const later = answer(s, 'habit:a', TODAY, 'later'); assert.equal(ask(later).items.length, 0); assert.equal(ask(later, 600, addDays(TODAY, 1)).items.length, 1);
  const wrong = answer(s, 'habit:a', TODAY, 'wrong'); assert.equal(ask(wrong, 600, addDays(TODAY, 13)).items.length, 0); assert.equal(ask(wrong, 600, addDays(TODAY, 14)).items.length, 1);
  s = { ...s, mind: { ...s.mind, times: { 'habit:a': '18:15' } } }; assert.equal(ask(s).items[0].time, '18:15'); assert.equal(ask(s).items[0].timeFrom, 'you');
});
test('MIND: health rules win. A tired body gets rest, never a workout', () => {
  const s = state({ profile, quests: [quest('w', { type: 'workout' })], workoutLogs: [log(addDays(TODAY, -1))] }); s.person.focus = 'body';
  const ids = ask(s).items; assert.ok(ids.some((r) => r.id === 'rest')); assert.ok(!ids.some((r) => /workout/i.test(r.title)));
  assert.ok(ask({ ...s, workoutLogs: [log(addDays(TODAY, -3))] }).items.some((r) => r.id !== 'rest' && r.kind === 'body'));
});
test('MIND: it never tells anyone to skip food, health, transport, study or bills', () => {
  const essentials = ['Food', 'Health', 'Transport', 'Study', 'Bills'], list = Array.from({ length: 28 }, (_, i) => essentials.map((category, j) => expense(`e${i}-${j}`, addDays('2026-12-01', i), 90000, { category }))).flat();
  const s = state({ expenses: list, settings: { currency: 'INR', theme: 'system', budget: 100000, chime: false } });
  for (const r of ask(s, 1200).items) assert.doesNotMatch(`${r.title} ${r.why}`, /(skip|cut|avoid|less|stop)[^.]*(food|health|medicine|transport|study|bill)/i);
});
test('MIND: suggestions never change a record', () => { const s = state({ quests: [quest('a')] }), before = JSON.stringify(s); ask(s); weeklyReview(s, TODAY); assert.equal(JSON.stringify(s), before); });
test('weekly review counts what happened and stays quiet without data', () => {
  const s = state({ quests: [quest('a'), quest('b')], completions: { a: done(...[1, 2, 3, 4, 5].map((n) => addDays(TODAY, -n))) } }), v = weeklyReview(s, TODAY);
  assert.equal(v.kept, 5); assert.equal(v.best.quest.id, 'a'); assert.equal(weeklyReview(state(), TODAY).due, 0);
});

test('health: BMI is judged only for adults of a known age, and bad input gives no number', () => {
  assert.deepEqual(bmi({ height: 170, weight: 65, age: 30 }), { status: 'adult', value: 22.5, range: 'usual' });
  assert.equal(bmi({ height: 172, weight: 53.8, age: 30 }).range, 'below', '18.2 is not in the usual range');
  assert.equal(bmi({ height: 170, weight: 80, age: 30 }).range, 'above'); assert.equal(bmi({ height: 170, weight: 100, age: 30 }).range, 'well-above');
  assert.equal(bmi({ height: 170, weight: 65, age: 17 }).range, undefined); assert.equal(bmi({ height: 170, weight: 65, age: null }).status, 'no-age');
  for (const p of [null, {}, { height: 0, weight: 60 }, { height: -1, weight: 60 }, { height: NaN, weight: 60 }]) assert.equal(bmi(p).status, 'missing');
  const clean = sanitize({ ...state(), profile: { ...profile, height: 9999, weight: '65', age: 5 } }, TODAY).profile; assert.deepEqual([clean.height, clean.weight, clean.age], [null, null, null]);
});
test('health: rest after full-body days and after three days in a row', () => {
  const on = (...n) => ({ ...state({ profile }), workoutLogs: n.map((x) => log(addDays(TODAY, -x))) });
  assert.equal(recovery(on(1), TODAY).reason, 'same'); assert.equal(recovery(on(2), TODAY).status, 'ready'); assert.equal(recovery(on(0), TODAY).status, 'done');
  assert.equal(recovery({ ...on(1, 2, 3), profile: { ...profile, daysPerWeek: 6 } }, TODAY).reason, 'run'); assert.equal(recovery(state(), TODAY).status, 'ready');
});
test('learning code never mentions health details or moods', () => {
  const dir = new URL('../site/js/ml/', import.meta.url);
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), /injur|weight:|\.weight\b|height|\bbmi\b|\.age\b|mood|\.reset\b|\.profile\b/i, f);
});

test('goals: phases, pace and gentle words', () => {
  const goal = (finished, extra = {}) => ({ id: 'g', name: 'G', focus: 'mind', start: '2026-12-01', due: '2027-01-30', minutes: 20, closed: null, stages: [0, 1, 2, 3].map((i) => ({ id: `s${i}`, name: `S${i}`, done: i < finished ? TODAY : null })), ...extra });
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => goalView(goal(n, { due: null }), TODAY).phase), ['start', 'early', 'halfway', 'last', 'finished']);
  assert.equal(goalView(goal(0), '2026-12-01').pace, 'on'); assert.equal(goalView(goal(0), '2027-01-20').pace, 'behind'); assert.equal(goalView(goal(1), '2027-02-01').pace, 'past');
  for (const n of [0, 1, 2, 3, 4]) assert.doesNotMatch(coach(goal(n), '2027-02-01'), /fail|lazy|must|shame/i);
});

test('units: kg stays exact, lb comes back as typed, and nothing stored changes with the setting', () => {
  assert.equal(stored('weight', 12.5, 'metric'), 12.5); assert.equal(withUnit('weight', 68, 'metric'), '68 kg');
  for (let lb = 0.5; lb <= 700; lb += 0.5) assert.equal(shown('weight', stored('weight', lb, 'imperial'), 'imperial'), lb);
  assert.equal(shown('height', null, 'imperial'), null); assert.equal(shown('height', 172, 'imperial'), 67.7);
  const s = sanitize({ ...state(), settings: { currency: 'INR', theme: 'dark', budget: 5, chime: true } }, TODAY).settings; assert.deepEqual([s.units, s.dates, s.budget], ['metric', 'day', 5]);
});
test('RESET: every kind of support leads somewhere real, and ids stay unique', () => {
  assert.equal(new Set(RESET.map((x) => x.id)).size, RESET.length); assert.equal(GAMES.length, 10);
  for (const k of Object.keys(SUPPORT)) { const list = suggestions(k); assert.ok(list.length && list.every(find), k); }
  for (const x of EXERCISES) assert.ok((x.steps ?? x.breath).every(([t, s]) => t && s > 0));
});
test('RESET: words of danger are noticed, ordinary bad days are not', () => {
  for (const t of ['I want to die', 'thinking about suicide', "I don’t want to live", 'i might hurt myself', 'marna chahta hoon']) assert.ok(soundsUrgent(t), t);
  for (const t of ['this exam is killing me', 'my phone died', 'I hate Mondays', 'I am so tired']) assert.ok(!soundsUrgent(t), t);
});

test('version 3 data moves to version 4 with nothing lost', () => {
  const { person, seen, goals, mind, reset, ...old } = state({ quests: [quest('a')], completions: { a: done('2026-12-02') }, expenses: [expense('x', '2026-12-02', 500)], profile }), now = sanitize(migrate({ ...old, version: 3 }, TODAY), TODAY);
  assert.equal(now.version, VERSION); assert.deepEqual(now.completions, old.completions); assert.deepEqual(now.expenses, old.expenses); assert.deepEqual(now.profile, { ...old.profile, history: null, sessionMinutes: null, caution: false }); assert.equal(now.quests.length, 1); assert.deepEqual(now.goals, []); assert.equal(now.person.asked, false);
});

test('sign-in: nothing pretends to work, and phone codes stay off', async () => {
  assert.equal(PROVIDERS.find((p) => p.id === 'phone').status, 'unavailable');
  for (const p of [...PROVIDERS.map((x) => x.id), 'nobody']) await assert.rejects(signIn(p));
});
test('OTP simulator: random, short-lived, few tries, single use, and never shipped', () => {
  let t = 0; const otp = createOtpSimulator({ now: () => t }), phone = '+919999999999', { code } = otp.request(phone), wrong = code === '000000' ? '000001' : '000000';
  assert.throws(() => otp.request(phone)); assert.throws(() => otp.request('12')); assert.equal(otp.verify(phone, wrong), false); assert.equal(otp.verify(phone, code), true); assert.equal(otp.verify(phone, code), false);
  t += 61_000; const b = otp.request(phone).code; for (let i = 0; i < 5; i++) otp.verify(phone, b === '000000' ? '000001' : '000000'); assert.equal(otp.verify(phone, b), false);
  t += 61_000; const c = otp.request(phone).code; t += 301_000; assert.equal(otp.verify(phone, c), false);
  for (const f of readdirSync(new URL('../site/', import.meta.url), { recursive: true }).filter((x) => /\.(js|html)$/.test(x))) assert.doesNotMatch(readFileSync(new URL(`../site/${f.replaceAll('\\', '/')}`, import.meta.url), 'utf8'), /otp-?simulator/i, f);
});
