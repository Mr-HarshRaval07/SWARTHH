import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TODAY, bill, done, quest, state } from './helpers.mjs';
import { breakOn, dropBreak, endBreak, isEasy, nextBreak, pastBreaks, putBreak, setEasy } from '../site/js/domain/rest.js';
import { addCount, addMinutes, isDone, isOpen, setCompletion, targetOn } from '../site/js/domain/quests.js';
import { bossView, plannedXp } from '../site/js/domain/bossEngine.js';
import { advance } from '../site/js/domain/game.js';
import { waiting } from '../site/js/domain/reminders.js';
import { streaks } from '../site/js/domain/streakEngine.js';
import { sessionMs } from '../site/js/domain/timer.js';
import { changesBetween, reverse } from '../site/js/domain/undo.js';
import { totalXp } from '../site/js/domain/xpEngine.js';
import { addDays } from '../site/js/domain/dates.js';
import { forecastMonth } from '../site/js/domain/financeEngine.js';
import { outlooksFor, recommend } from '../site/js/mind/orchestrator.js';
import { habitRows } from '../site/js/ml/habitModel.js';
import { migrate } from '../site/js/storage/migrations.js';
import { sanitize } from '../site/js/storage/schema.js';
import { afterSleep, isLate, linesOf } from '../site/js/domain/todos.js';

const day = (n) => addDays(TODAY, n), pause = (from, to, id = 'p') => ({ id, from, to });
const span = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
const run = (s, on = TODAY) => streaks(s, on);
/** Kept every day from 1 December until ten days ago, then nothing. */
const stopped = (pauses = []) => state({ quests: [quest('a')], completions: { a: done(...span('2026-12-01', day(-11))) }, pauses });

test('a break keeps the streak and leaves the shield alone, and without it the streak is lost', () => {
  assert.equal(run(stopped()).quests.a.current, 0);
  const s = run(stopped([pause(day(-10), day(-1))])); assert.equal(s.quests.a.current, 19); assert.deepEqual(s.shields, {}); assert.equal(s.shieldReady, true);
  assert.equal(run(stopped([pause(day(-10), null)]), day(200)).quests.a.current, 19, 'an open break lasts');
  assert.equal(run(stopped([pause(day(-10), day(-5))])).quests.a.current, 0, 'days after the break count again');
});
test('a quest done during a break still adds to its streak and earns XP', () => {
  const s = setCompletion(stopped([pause(day(-10), null)]), 'a', TODAY, { done: true }); assert.equal(run(s).quests.a.current, 20); assert.equal(totalXp(advance(s, TODAY)), 10);
});
test('on a break nothing is waiting: no reminder, no boss points, and only money is suggested', () => {
  const late = quest('a', { reminder: '08:00' }), open = state({ quests: [late], bills: [bill('rent', 31, 5000)] }), resting = { ...open, pauses: [pause(TODAY, TODAY)] };
  assert.equal(waiting(open, TODAY, 600).length, 1); assert.equal(waiting(resting, TODAY, 600).length, 0);
  assert.equal(isOpen(resting, late, TODAY), false); assert.equal(isOpen(resting, late, day(1)), true); assert.equal(plannedXp(open, TODAY), 10);
  const ask = (s) => recommend({ state: s, today: TODAY, nowMinutes: 600, streaks: run(s), outlooks: outlooksFor(s, null, TODAY, 600), forecast: forecastMonth(s, TODAY), cash: String }).items.map((r) => r.kind);
  assert.ok(ask(open).some((k) => k !== 'money')); assert.ok(ask(resting).every((k) => k === 'money')); assert.ok(ask(resting).length > 0);
});
test('a break can be planned, ended early, deleted and undone', () => {
  const s = putBreak(state(), pause(day(-3), null)); assert.equal(breakOn(s, TODAY).id, 'p'); assert.equal(breakOn(s, day(-4)), null);
  const ended = endBreak(s, TODAY); assert.deepEqual(ended.pauses, [pause(day(-3), day(-1))]); assert.equal(breakOn(ended, TODAY), null);
  assert.deepEqual(reverse(ended, changesBetween(s, ended)).state.pauses, s.pauses);
  assert.deepEqual(endBreak(putBreak(state(), pause(TODAY, day(3))), TODAY).pauses, [], 'ended on its first day, nothing is left');
  const both = putBreak(putBreak(state(), pause(day(9), day(12), 'x')), pause(day(4), day(6), 'y')); assert.equal(nextBreak(both, TODAY).id, 'y'); assert.equal(endBreak(both, TODAY).pauses.length, 2, 'planned breaks stay');
  assert.equal(putBreak(both, pause(day(5), day(7), 'y')).pauses.length, 2, 'changing it makes no second one'); assert.equal(dropBreak(both, 'x').pauses.length, 1);
});
test('an easy day asks for less, but never for less water or protein', () => {
  const q = { r: quest('r', { type: 'reading', target: 20 }), one: quest('one', { type: 'meditation', target: 1 }), c: quest('c', { type: 'count', target: 7 }), water: quest('water', { type: 'count', target: 8 }), protein: quest('protein', { type: 'count', target: 3 }), h: quest('h') };
  const s = setEasy(state({ quests: Object.values(q) }), TODAY, true), goals = (on) => Object.values(q).map((x) => targetOn(s, x, on));
  assert.deepEqual(goals(TODAY), [5, 1, 4, 8, 3, 10]); assert.deepEqual(goals(day(1)), [20, 1, 7, 8, 3, 10], 'only that day'); assert.equal(sessionMs(s, q.r, TODAY), 5 * 60_000);
  assert.equal(isDone(addMinutes(s, q.r, TODAY, 5), 'r', TODAY), true); assert.equal(plannedXp(s, TODAY) < plannedXp(s, day(1)), true);
});
test('switching an easy day on or off checks again what was already done and keeps the minutes', () => {
  const r = quest('r', { type: 'reading', target: 20 }), c = quest('c', { type: 'count', target: 8 });
  let s = addMinutes(state({ quests: [r, c] }), r, TODAY, 6); s = addCount(s, c, TODAY, 3); assert.equal(isDone(s, 'r', TODAY), false);
  const easy = setEasy(s, TODAY, true); assert.equal(isEasy(easy, TODAY), true); assert.equal(isDone(easy, 'r', TODAY), true); assert.equal(easy.completions.r[TODAY].minutes, 6); assert.equal(isDone(easy, 'c', TODAY), false);
  const back = setEasy(easy, TODAY, false); assert.equal(isDone(back, 'r', TODAY), false); assert.equal(back.completions.r[TODAY].minutes, 6); assert.deepEqual(back.easy, {});
  assert.deepEqual(reverse(easy, changesBetween(s, easy)).state.easy, {});
});
test('switching an easy day on and off again and again earns nothing extra', () => {
  const r = quest('r', { type: 'reading', target: 20 }); let s = advance(addMinutes(state({ quests: [r] }), r, TODAY, 6), TODAY); const before = totalXp(s);
  for (let i = 0; i < 4; i++) s = advance(setEasy(s, TODAY, i % 2 === 0), TODAY);
  assert.equal(totalXp(s), before);
});
test('the habit model leaves break days out, and learns from what was done on them anyway', () => {
  const days = span(day(-20), day(-1)), at = (list) => Object.fromEntries(list.map((d) => [d, { done: true, at: 500 }])), s = state({ quests: [quest('a')], completions: { a: at(days.slice(0, 10)) }, seen: Object.fromEntries(days.map((d) => [d, true])) });
  const resting = { ...s, pauses: [pause(days[10], days[14])] }, used = (x) => new Set(habitRows(x, TODAY).map((r) => r.day));
  assert.ok(used(s).has(days[12])); assert.ok(!used(resting).has(days[12])); assert.ok(used(resting).has(days[16]));
});
test('data from version 6 gets no breaks and loses nothing, and broken breaks are dropped', () => {
  const { pauses, easy, ...old } = state({ quests: [quest('a')], completions: { a: done(TODAY) } }); old.version = 6; delete old.settings.hideStreaks;
  const next = sanitize(migrate(old, TODAY), TODAY); assert.equal(next.version, 7); assert.deepEqual([next.pauses, next.easy, next.settings.hideStreaks], [[], {}, false]); assert.deepEqual(next.completions, old.completions); assert.equal(next.quests.length, 1);
  const mixed = sanitize({ ...state(), easy: { [TODAY]: true, soon: true, [day(1)]: 'yes' }, pauses: [pause(TODAY, null), pause(TODAY, day(-1), 'back'), pause('soon', null, 'bad'), { id: 'n', from: TODAY }, null, { ...pause(TODAY, TODAY, 'why'), reason: 'secret' }] }, TODAY);
  assert.deepEqual(mixed.pauses, [pause(TODAY, null), pause(TODAY, TODAY, 'why')]); assert.deepEqual(mixed.easy, { [TODAY]: true });
});
test('clear my mind: one line is one thing, marks in front go, and numbers that belong stay', () => {
  assert.deepEqual(linesOf('- Email sir\n\n 2. Pack bag \n* Call home\n10 pages of unit 3\n3.5 km walk\r\n'), ['Email sir', 'Pack bag', 'Call home', '10 pages of unit 3', '3.5 km walk']);
  assert.deepEqual([0, 239, 240, 1199, 1200, 1439].map(isLate), [true, true, false, false, true, true]); assert.deepEqual([afterSleep(TODAY, 60), afterSleep(TODAY, 1300)], [TODAY, day(1)]);
});
test('the boss gets weaker with every rested day, and neither starting nor ending a break changes the fight at once', () => {
  const mon = '2026-12-07', on = (n) => addDays(mon, n), all = (s, d) => advance(['a', 'b', 'c'].reduce((x, id) => setCompletion(x, id, d, { done: true }), s), d);
  const fought = advance(all(all(state({ quests: ['a', 'b', 'c'].map((id) => quest(id)) }), mon), on(1)), on(2)), full = bossView(fought, on(2)).hp; assert.equal(full, 147);
  const ill = advance({ ...fought, pauses: [pause(on(2), null)] }, on(2)), hp = (n) => bossView(ill, on(n)).hp; assert.equal(hp(2), full, 'nothing changes on the first day'); assert.deepEqual([3, 4, 5, 6].map(hp), [126, 105, 84, 42]);
  assert.equal(advance(ill, on(6)).ledger.filter((e) => e.source === 'boss').length, 1, 'two good days are enough when the rest was a break');
  assert.equal(bossView(endBreak(ill, on(4)), on(4)).hp, 105, 'ending it keeps what was rested'); assert.equal(bossView({ ...state({ quests: [quest('a')] }), pauses: [pause(on(0), on(6))] }, on(6)).defeated, false, 'a week of rest alone beats nobody');
});
test('breaks that overlap become one, and finished ones can be found again', () => {
  const of = (...list) => list.reduce(putBreak, state()).pauses.map((p) => [p.from, p.to]);
  assert.deepEqual(of(pause(day(2), day(4), 'x'), pause(day(0), day(3), 'y')), [[day(0), day(4)]]); assert.deepEqual(of(pause(day(5), day(6), 'x'), pause(day(1), day(2), 'z'), pause(day(0), null, 'y')), [[day(0), null]]);
  assert.deepEqual(of(pause(day(0), day(1), 'x'), pause(day(3), day(4), 'z'), pause(day(1), day(3), 'y')), [[day(0), day(4)]]); assert.equal(of(pause(day(0), day(1), 'x'), pause(day(3), day(4), 'y')).length, 2);
  const s = [pause(day(-9), day(-8), 'x'), pause(day(-5), day(-4), 'z'), pause(day(0), null, 'y')].reduce(putBreak, state()); assert.deepEqual(pastBreaks(s, TODAY).map((p) => p.id), ['z', 'x']);
});
