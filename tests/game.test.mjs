import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, TODAY, bill, done, expense, quest, state } from './helpers.mjs';
import { DAILY_MAX, RANKS, habitRewards, levelFor, rankFor, stats, totalXp, xpForLevel, xpOn } from '../site/js/domain/xpEngine.js';
import { bossHp, bossView, plannedXp } from '../site/js/domain/bossEngine.js';
import { budgetToday, burnRate, daysToCheck, defaultCurrency, money, parseAmount, safeAllowance } from '../site/js/domain/budgetEngine.js';
import { pendingBills } from '../site/js/domain/bills.js';
import { advance } from '../site/js/domain/game.js';
import { addDays, addMonths, isDay, weekStart } from '../site/js/domain/dates.js';
import { archive, daysOn, knowsDays, reschedule, restore, setCompletion } from '../site/js/domain/quests.js';
import { streaks } from '../site/js/domain/streakEngine.js';
import { startTimer, pauseTimer, stopTimer } from '../site/js/domain/timer.js';
import { reminderStatus, waiting } from '../site/js/domain/reminders.js';

test('levels and ranks match the published table', () => {
  assert.deepEqual(RANKS.map((r) => [r.rank, r.level, r.xp]), [['E', 1, 0], ['D', 10, 1260], ['C', 20, 3610], ['B', 35, 9010], ['A', 50, 16660], ['S', 70, 30360]]);
  assert.equal(xpForLevel(2), 100); assert.equal(xpForLevel(3), 210);
  assert.equal(levelFor(1259), 9); assert.equal(levelFor(1260), 10); assert.equal(rankFor(9), 'E'); assert.equal(rankFor(99), 'S');
  assert.equal(DAILY_MAX, 150);
});
test('dates are local and safe across months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(addMonths('2027-01', -1), '2026-12'); assert.equal(weekStart('2027-01-03'), '2026-12-28'); assert.equal(isDay('2026-02-30'), false);
});
test('daily caps hold, and repeating the rules pays nothing extra', () => {
  const quests = [quest('r', { type: 'reading' }), quest('m', { type: 'meditation' }), ...['a', 'b', 'c', 'd'].map((x) => quest(x)), quest('w', { type: 'count' })];
  let s = state({ quests, workoutLogs: [{ id: '1', day: TODAY }, { id: '2', day: TODAY }], surprises: { [TODAY]: true }, completions: { r: { [TODAY]: { minutes: 90, done: true } }, m: { [TODAY]: { minutes: 60, done: true } }, ...Object.fromEntries(['a', 'b', 'c', 'd', 'w'].map((x) => [x, done(TODAY)])) } });
  s = advance(s, TODAY);
  assert.deepEqual(['workout', 'reading', 'meditation', 'habit', 'surprise'].map((k) => xpOn(s, TODAY, k)), [40, 30, 20, 30, 20]);
  assert.equal(advance(s, TODAY), s);
  assert.deepEqual(stats(s), { Strength: 4, Mind: 3, Calm: 2, Wealth: 0 });
});
test('unticking today takes XP back once; ticking a past day pays nothing', () => {
  let s = advance(state({ quests: [quest('a')], completions: { a: done(TODAY) } }), TODAY);
  assert.equal(totalXp(s), 10);
  s = advance(setCompletion(s, 'a', TODAY, null), TODAY);
  assert.equal(totalXp(s), 0); assert.equal(s.ledger.length, 2);
  s = advance(setCompletion(s, 'a', '2026-12-29', { done: true }), TODAY);
  assert.equal(totalXp(s), 0);
});
test('boss HP is 70% of capped planned XP, and new users are not charged for earlier days', () => {
  const quests = [quest('r', { type: 'reading', target: 120 }), ...['a', 'b', 'c', 'd', 'e'].map((x) => quest(x))];
  const s = state({ quests });
  assert.equal(plannedXp(s, TODAY), 60);
  assert.equal(bossHp(s, '2026-12-28'), Math.round(60 * 7 * 0.7));
  assert.equal(bossHp({ ...s, startedDay: '2027-01-02' }, '2026-12-28'), 84);
  assert.equal(bossHp(state(), '2026-12-28'), 50);
});
test('B11: boss health follows the plan through the first day with a hit, then locks', () => {
  const next = '2026-12-31', hp = (s) => s.bosses['2026-12-28'];
  let s = advance(state({ quests: [quest('w', { type: 'workout', schedule: [{ from: '2026-12-01', days: [3] }] }), quest('a')], completions: { a: done(TODAY) } }), TODAY);
  const early = hp(s).hp;
  assert.equal(hp(s).locked, false);
  s = advance({ ...s, quests: [...s.quests, quest('b'), quest('r', { type: 'reading', target: 30 })] }, TODAY);
  assert.ok(hp(s).hp > early); assert.equal(hp(s).hp, bossHp(s, '2026-12-28'));
  const fair = hp(s).hp;
  s = advance(s, next); assert.deepEqual(hp(s), { hp: fair, locked: true });
  assert.equal(hp(advance({ ...s, quests: [] }, next)).hp, fair); assert.equal(hp(advance({ ...s, quests: [...s.quests, quest('c')] }, next)).hp, fair);
});
test('a beaten boss pays 100 once, stays beaten the same day, and the bonus deals no damage', () => {
  let s = advance(state({ quests: [quest('w', { type: 'workout', schedule: [{ from: '2026-12-01', days: [3] }] })], workoutLogs: [{ id: '1', day: TODAY }], surprises: { [TODAY]: true } }), TODAY);
  assert.equal(bossView(s, TODAY).defeated, true); assert.equal(bossView(s, TODAY).dealt, 60); assert.equal(totalXp(s), 160);
  s = advance({ ...s, quests: [...s.quests, quest('a'), quest('b')] }, TODAY); assert.equal(totalXp(s), 160);
  assert.equal(totalXp(advance(s, '2026-12-31')), 160);
});
test('budget XP is decided once the day is closed and survives later edits', () => {
  const base = state({ settings: { currency: 'INR', budget: 310000 }, expenses: [expense('x', '2026-12-29', 1000)] });
  assert.equal(xpOn(advance(base, '2026-12-29'), '2026-12-29', 'budget'), 0);
  assert.equal(xpOn(advance(base, TODAY), '2026-12-29', 'budget'), 0);
  let s = advance({ ...base, budgetChecked: '2026-12-29' }, TODAY);
  assert.equal(xpOn(s, '2026-12-29', 'budget'), 10);
  s = advance({ ...s, expenses: [expense('x', '2026-12-29', 99_999_900)] }, TODAY); assert.equal(totalXp(s), 10);
  s = advance({ ...s, expenses: [] }, TODAY); assert.equal(totalXp(s), 10);
  s = advance({ ...s, expenses: [expense('y', '2026-12-29', 100)] }, TODAY); assert.equal(totalXp(s), 10);
});
test('no budget XP for untracked, backdated, overspent or budget-free days', () => {
  const settings = { currency: 'INR', budget: 310000 };
  const pay = (extra) => totalXp(advance(state({ settings, budgetChecked: '2026-12-29', ...extra }), TODAY));
  assert.equal(pay({}), 0);
  assert.equal(pay({ expenses: [expense('x', '2026-12-29', 100, { createdDay: TODAY })] }), 0);
  assert.equal(pay({ expenses: [expense('x', '2026-12-29', 400000)] }), 0);
  assert.equal(pay({ noSpend: { '2026-12-29': true } }), 10);
  const free = advance(state({ expenses: [expense('x', '2026-12-29', 100)] }), TODAY);
  assert.equal(totalXp(advance({ ...free, settings }, TODAY)), 0);
});
test('Sunday budget XP can finish last week\'s boss on Monday', () => {
  let s = state({ settings: { currency: 'INR', budget: 310000 }, noSpend: { '2026-12-27': true }, budgetChecked: '2026-12-27', bosses: { '2026-12-21': { hp: 50, locked: true } }, ledger: [{ id: 'q', day: '2026-12-26', source: 'workout', ref: '2026-12-26', xp: 40 }] });
  s = advance(s, '2026-12-28');
  assert.equal(totalXp(s), 150); assert.equal(advance(s, '2026-12-28'), s);
});
test('B12: a forgotten expense counts before the day is closed, and never after', () => {
  const day = '2026-12-29', base = advance(state({ settings: { currency: 'INR', budget: 310000 }, expenses: [expense('x', day, 100)] }), TODAY);
  assert.deepEqual(daysToCheck(base, TODAY), [day]); assert.equal(base.budgetDays[day], undefined);
  const late = expense('y', day, 9_000_000, { createdDay: TODAY });
  const honest = advance({ ...base, expenses: [...base.expenses, late], budgetChecked: day }, TODAY);
  assert.equal(honest.budgetDays[day].kept, false); assert.equal(totalXp(honest), 0);
  const closed = advance({ ...base, budgetChecked: day }, TODAY), after = advance({ ...closed, expenses: [...closed.expenses, late] }, TODAY);
  assert.equal(totalXp(closed), 10); assert.deepEqual(after.budgetDays, closed.budgetDays); assert.equal(totalXp(after), 10); assert.deepEqual(daysToCheck(after, TODAY), []);
});
test('B12: an unanswered day closes by itself after a week', () => {
  const s = state({ settings: { currency: 'INR', budget: 310000 }, expenses: [expense('x', '2026-12-20', 100)] });
  assert.equal(advance(s, '2026-12-27').budgetDays['2026-12-20'], undefined); assert.equal(advance(s, '2026-12-28').budgetDays['2026-12-20'].kept, true);
});
test('B9: archiving and restoring keeps the weekdays, even all on one day', () => {
  const made = quest('a', { schedule: [{ from: TODAY, days: [1, 3, 5] }] }), back = restore(archive(made, TODAY), TODAY);
  assert.deepEqual(daysOn(back, TODAY), [1, 3, 5]); assert.equal(back.archived, false);
  const older = quest('b', { schedule: [{ from: '2026-12-01', days: [6, 7] }] }), later = restore(archive(older, '2026-12-20'), TODAY);
  assert.deepEqual(daysOn(later, TODAY), [6, 7]); assert.deepEqual(daysOn(later, '2026-12-22'), []);
  assert.equal(knowsDays({ ...made, schedule: [{ from: TODAY, days: [] }] }), false); assert.equal(knowsDays(archive(made, TODAY)), true);
});
test('B10: the habit reward count matches what is paid', () => {
  const make = (n) => state({ quests: ['a', 'b', 'c', 'd', 'e'].map((x) => quest(x)), completions: Object.fromEntries(['a', 'b', 'c', 'd', 'e'].slice(0, n).map((x) => [x, done(TODAY)])) });
  for (const [n, earned, left] of [[0, 0, 3], [2, 2, 1], [5, 3, 0]]) { const r = habitRewards(make(n), TODAY); assert.deepEqual([r.earned, r.left, r.done], [earned, left, n]); assert.equal(xpOn(advance(make(n), TODAY), TODAY, 'habit'), earned * 10); }
});
test('bills are set aside and never break one day\'s budget', () => {
  const s = state({ settings: { currency: 'INR', budget: 100000 }, bills: [bill('rent', 5, 38000)], expenses: [expense('r', '2026-11-05', 38000, { billId: 'rent', note: 'Rent', category: 'Bills' })] });
  assert.equal(pendingBills(s, '2026-12')[0].day, '2026-12-05');
  assert.equal(safeAllowance(s, '2026-12-01'), 2000);
  const paid = { ...s, expenses: [...s.expenses, expense('r2', '2026-12-05', 38000, { billId: 'rent', note: 'something else', category: 'Other' })] };
  assert.equal(pendingBills(paid, '2026-12').length, 0);
  assert.equal(safeAllowance(paid, '2026-12-01'), 2000); assert.equal(budgetToday(paid, '2026-12-05').spent, 0);
  assert.equal(pendingBills({ ...s, bills: [bill('rent', 31, 1, { from: '2026-01' })], expenses: [] }, '2026-02')[0].day, '2026-02-28');
});
test('burn rate warns before the money runs out', () => {
  const s = (amount) => state({ settings: { currency: 'INR', budget: 310000 }, expenses: [expense('x', '2026-12-02', amount)] });
  assert.equal(burnRate(s(50000), '2026-12-10').status, 'ok'); assert.equal(burnRate(s(200000), '2026-12-10').status, 'fast');
  assert.equal(burnRate(s(310001), '2026-12-10').status, 'over'); assert.equal(burnRate(s(200000), '2026-12-02').status, 'early');
});
test('amounts and currencies', () => {
  assert.equal(parseAmount('1,250.5'), 125050);
  for (const bad of ['', '0', '-5', '1.234', 'abc', '1e5']) assert.equal(parseAmount(bad), null);
  assert.equal(money(12345600, 'INR', 'en-US'), '₹1,23,456'); assert.equal(money(12345650, 'USD', 'en-US'), '$123,456.50');
  assert.equal(defaultCurrency('en-US', 'Asia/Calcutta'), 'INR'); assert.equal(defaultCurrency('en-GB', 'Europe/London'), 'GBP');
});
test('one shield a week saves the first miss; the second miss breaks the streak', () => {
  const run = (...days) => streaks(state({ quests: [quest('a', { schedule: [{ from: '2026-12-21', days: ALL }] })], completions: { a: done(...days) } }), TODAY);
  const one = run('2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29');
  assert.equal(one.quests.a.current, 8); assert.equal(one.shields['2026-12-21'].day, '2026-12-23'); assert.equal(one.shieldReady, true);
  assert.equal(run('2026-12-21', '2026-12-22', '2026-12-24', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29').quests.a.current, 4);
});
test('rest days and schedule changes do not break streaks, and the longest streak gets the shield', () => {
  const s = state({ quests: [quest('a', { schedule: [{ from: '2026-12-21', days: [1, 3, 5] }] })], completions: { a: done('2026-12-21', '2026-12-23', '2026-12-25', '2026-12-28') } });
  assert.equal(streaks(s, TODAY).quests.a.current, 4);
  assert.equal(streaks({ ...s, quests: [reschedule(s.quests[0], ALL, TODAY)] }, TODAY).quests.a.current, 4);
  const two = state({ quests: [quest('x', { schedule: [{ from: '2026-12-22', days: ALL }] }), quest('y', { schedule: [{ from: '2026-12-21', days: ALL }] })], completions: { x: done('2026-12-22'), y: done('2026-12-21', '2026-12-22') } });
  assert.equal(streaks(two, '2026-12-24').quests.y.current, 2); assert.equal(streaks(two, '2026-12-24').quests.x.current, 0);
});
test('timers survive reloads, stop at the target and credit the day they ended', () => {
  const at = (d, h, m) => new Date(2026, 11, d, h, m).getTime(), s = state({ quests: [quest('r', { type: 'reading', target: 20 })] });
  assert.deepEqual(stopTimer(startTimer(s, 'r', at(30, 9, 0)), at(30, 9, 7)).completions.r[TODAY], { minutes: 7, done: false });
  assert.deepEqual(stopTimer(startTimer(s, 'r', at(30, 9, 0)), at(30, 18, 0)).completions.r[TODAY], { minutes: 20, done: true });
  const paused = pauseTimer(startTimer(s, 'r', at(30, 9, 0)), at(30, 9, 5));
  assert.equal(stopTimer(startTimer(paused, 'r', at(30, 12, 0)), at(30, 12, 3)).completions.r[TODAY].minutes, 8);
  const late = stopTimer(startTimer(s, 'r', at(29, 22, 0)), at(30, 9, 0));
  assert.equal(late.completions.r['2026-12-29'].minutes, 20); assert.equal(xpOn(late, '2026-12-29', 'reading'), 20);
});
test('due for an hour, then overdue', () => {
  const q = quest('a', { reminder: '07:30' }), s = state({ quests: [q] });
  assert.deepEqual([449, 450, 509, 510].map((m) => reminderStatus(s, q, TODAY, m)), ['later', 'due', 'due', 'overdue']);
  assert.equal(waiting(s, TODAY, 600).length, 1); assert.equal(waiting({ ...s, completions: { a: done(TODAY) } }, TODAY, 600).length, 0);
});
