import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLLECTIONS, LESSONS, PILLARS } from '../site/js/data/lessons.js';
import { lessonOfDay, searchLessons, toggleFave, toggleRead } from '../site/js/domain/dailyCode.js';
import { addDays } from '../site/js/domain/dates.js';
import { lifeAdvice } from '../site/js/mind/life.js';
import { answer } from '../site/js/mind/orchestrator.js';
import { emptyState, sanitize } from '../site/js/storage/schema.js';

const DAY = '2026-06-10';
test('every lesson is complete, short, and has one sensible answer', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const l of LESSONS) {
    assert.match(l.id, /^[a-z0-9-]+$/); assert.ok(PILLARS[l.pillar], l.id); assert.ok(l.minutes >= 1 && l.minutes <= 3, l.id); assert.ok(['Easy', 'Some practice', 'Takes courage'].includes(l.level), l.id);
    for (const key of ['topic', 'title', 'say', 'why', 'example', 'action', 'context']) assert.ok(l[key]?.trim().length > 3, `${l.id} ${key}`);
    assert.ok(l.does.length >= 2 && l.avoid.length >= 2, l.id); assert.equal(l.quiz.options.length, 3, l.id); assert.ok(l.quiz.options[l.quiz.answer] && l.quiz.ask && l.quiz.because, l.id);
  }
  for (const [id, [name, line, ids]] of Object.entries(COLLECTIONS)) { assert.ok(name && line && ids.length >= 5, id); assert.equal(new Set(ids).size, ids.length); for (const x of ids) assert.ok(LESSONS.some((l) => l.id === x), `${id} ${x}`); }
});
test('search needs every word, ignores case, and an empty search shows everything', () => {
  assert.equal(searchLessons(LESSONS, '  ').length, LESSONS.length);
  assert.ok(searchLessons(LESSONS, 'WAITER').some((l) => l.id === 'waiter-kindness'));
  assert.deepEqual(searchLessons(LESSONS, 'waiter zebra'), []);
});
test("the day's lesson stays the same after reading it, moves on, and never runs out", () => {
  const first = lessonOfDay(LESSONS, {}, DAY);
  assert.equal(lessonOfDay(LESSONS, { [first.id]: DAY }, DAY), first);
  const done = {}; let day = DAY; const seen = new Set();
  for (let i = 0; i < LESSONS.length; i++) { const l = lessonOfDay(LESSONS, done, day); assert.ok(!seen.has(l.id)); seen.add(l.id); done[l.id] = day; day = addDays(day, 1); }
  assert.ok(lessonOfDay(LESSONS, done, day));
});
test('reading and favourites survive saving, and earn no XP', () => {
  let s = toggleFave(toggleRead(emptyState(DAY, 'INR'), 'on-time', DAY), 'queue-fair');
  s = sanitize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(s.code.done, { 'on-time': DAY }); assert.deepEqual(s.code.faves, ['queue-fair']); assert.equal(s.ledger.length, 0);
  s = toggleFave(toggleRead(s, 'on-time', DAY), 'queue-fair'); assert.deepEqual([s.code.done, s.code.faves], [{}, []]);
});
test('MIND offers a lesson only when asked for, and never repeats what someone wrote in My Life', () => {
  const s = emptyState(DAY, 'INR'), lesson = LESSONS[0];
  assert.deepEqual(lifeAdvice({ state: s }), []);
  assert.equal(lifeAdvice({ state: s, lesson })[0].action.data.to, `code/${lesson.id}`);
  assert.deepEqual(lifeAdvice({ state: toggleRead(s, lesson.id, DAY), lesson }), []);
  const mine = { ...s, life: [{ id: 'ambition', kind: 'ambition', text: 'Secret plan' }] }, [idea] = lifeAdvice({ state: mine });
  assert.equal(sanitize(answer(mine, idea.id, DAY, 'wrong')).mind.answers.length, 1, 'the answer survives a reload'); assert.doesNotMatch(JSON.stringify(idea), /Secret/);
  assert.deepEqual(lifeAdvice({ state: { ...mine, goals: [{ id: 'g', closed: null }] } }), []);
  assert.deepEqual(lifeAdvice({ state: { ...s, life: [{ id: 'm', kind: 'memory', text: 'x' }] } }), []);
});
