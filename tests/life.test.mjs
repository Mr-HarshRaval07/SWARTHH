import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TODAY, quest, state } from './helpers.mjs';
import { LIFE, MOST_PER_KIND, lifeOf, lifeText, putLife, reasonToShow } from '../site/js/domain/life.js';
import { elapsed, endsAt, newClock, pause, position, resume } from '../site/js/domain/clock.js';
import { dayOf, finishSession, pauseSession, questFor, resumeSession, sessionMinutes, startSession, stepsFor, view, workedMs } from '../site/js/domain/session.js';
import { VERSION, sanitize } from '../site/js/storage/schema.js';
import { migrate } from '../site/js/storage/migrations.js';

const MIN = 60_000, at = (h, m = 0) => new Date(2026, 11, 30, h, m).getTime();
test('My Life: single answers stay single, lists keep order, empty text removes', () => {
  let s = putLife(state(), { id: 'x', kind: 'about', text: ' Hello ' });
  s = putLife(s, { id: 'y', kind: 'about', text: 'Hi' });
  assert.equal(s.life.length, 1); assert.equal(lifeText(s, 'about'), 'Hi');
  s = ['one', 'two', 'three'].reduce((n, t) => putLife(n, { id: t, kind: 'reason', text: t }), s);
  s = putLife(s, { id: 'two', kind: 'reason', text: 'TWO' });
  assert.deepEqual(lifeOf(s, 'reason').map((x) => x.text), ['one', 'TWO', 'three']);
  assert.equal(putLife(s, { id: 'one', kind: 'reason', text: ' ' }).life.length, 3);
  for (let i = 0; i < 20; i++) assert.notEqual(reasonToShow(s, 'one').id, 'one');
  assert.equal(reasonToShow(state()), null);
});
test('My Life: imported entries are checked and limited', () => {
  const many = Array.from({ length: 50 }, (_, i) => ({ id: `r${i}`, kind: 'reason', text: 'x'.repeat(900) }));
  const s = sanitize({ life: [...many, { id: 'nope', kind: 'about', text: 'wrong id' }, { id: 'about', kind: 'reason', text: 'wrong kind' }, { id: 'z', kind: 'secret', text: 'x' }, { id: 'q', kind: 'hobby', text: 5 }, null] }, TODAY);
  assert.equal(s.life.length, MOST_PER_KIND); assert.ok(s.life.every((x) => x.text.length <= LIFE.reason.max));
});
test('My Life never reaches the learning code or a notification', () => {
  const root = new URL('../site/js/', import.meta.url);
  for (const f of readdirSync(new URL('ml/', root))) assert.doesNotMatch(readFileSync(new URL(`ml/${f}`, root), 'utf8'), /\blife\b|sessions|receipt/i, f);
});
test('clock: pausing, reloading and a sleeping tab never lose or invent time', () => {
  let c = newClock(at(9)); assert.equal(elapsed(c, at(9, 10)), 10 * MIN);
  c = JSON.parse(JSON.stringify(pause(c, at(9, 10)))); assert.equal(elapsed(c, at(18)), 10 * MIN); assert.equal(endsAt(c, 20 * MIN), null);
  c = resume(c, at(18)); assert.equal(elapsed(c, at(18, 5)), 15 * MIN); assert.equal(endsAt(c, 20 * MIN), at(18, 10));
  assert.deepEqual(resume(c, at(19)), c, 'starting twice changes nothing'); assert.equal(elapsed(c, at(17)), 10 * MIN, 'a clock set back never gives negative time');
  const steps = [{ name: 'a', ms: MIN }, { name: 'b', ms: 2 * MIN }];
  assert.equal(position(steps, 0).index, 0); assert.equal(position(steps, MIN).index, 1); assert.equal(position(steps, 3 * MIN).done, true); assert.equal(position(steps, 5 * MIN).over, 2 * MIN); assert.equal(position([], MIN).done, false);
});
test('sessions: study 45/10, breaks are not study time, and forgotten time does not count', () => {
  const steps = stepsFor({ name: 'Study', minutes: 45, rest: 10, rounds: 2 });
  assert.deepEqual(steps.map((s) => s.ms / MIN), [45, 10, 45]);
  let s = startSession(state(), { id: 's1', kind: 'study', title: 'Exam', steps }, at(9));
  assert.equal(view(s.session, at(9, 50)).step.kind, 'rest'); assert.equal(workedMs(s.session, at(9, 50)), 45 * MIN); assert.equal(workedMs(s.session, at(20)), 90 * MIN);
  s = pauseSession(s, at(9, 20)); s = resumeSession(s, at(12)); assert.equal(workedMs(s.session, at(12, 5)), 25 * MIN);
});
test('sessions: nothing is saved without the user, and one session is saved once', () => {
  let s = startSession(state({ quests: [quest('m', { type: 'meditation', target: 5 })] }), { id: 's1', kind: 'meditation', title: 'Calm', steps: stepsFor({ name: 'Calm', minutes: 5 }) }, at(23, 58));
  assert.equal(view(s.session, at(23, 58) + 6 * MIN).done, true); assert.equal(s.sessions.length, 0);
  assert.equal(dayOf(s.session, at(23, 58) + 600 * MIN), '2026-12-31', 'the day it ended, even when saved later');
  assert.equal(questFor(s, s.session, TODAY)?.id, 'm');
  const saved = finishSession(s, { minutes: 5, count: true }, at(23, 58) + 6 * MIN);
  assert.equal(saved.sessions.length, 1); assert.equal(saved.completions.m['2026-12-31'].minutes, 5); assert.equal(sessionMinutes(saved, '2026-12-31'), 0, 'already counted by the quest');
  const twice = finishSession({ ...saved, session: s.session }, { minutes: 5, count: true }, at(23, 58) + 6 * MIN);
  assert.equal(twice.sessions.length, 1); assert.equal(twice.completions.m['2026-12-31'].minutes, 5);
  assert.deepEqual(finishSession(s, { minutes: 3 }, at(23, 59)).completions, s.completions, 'no credit without asking');
});
test('version 4 data moves to version 5 with nothing lost, and a session with bad steps is dropped', () => {
  const { life, code, session, sessions, ...old } = state({ quests: [quest('a')], completions: { a: { [TODAY]: { done: true } } } });
  const next = sanitize(migrate({ ...old, version: 4, settings: { ...old.settings, palette: undefined, budget: 5000 } }, TODAY), TODAY);
  assert.equal(next.version, VERSION); assert.equal(next.quests.length, 1); assert.equal(next.settings.budget, 5000); assert.equal(next.settings.palette, 'basic'); assert.deepEqual(next.life, []);
  assert.equal(sanitize({ session: { id: 's', kind: 'x', steps: [{ ms: -5 }], startedAt: 'soon', elapsed: 0 } }, TODAY).session, null);
  assert.equal(sanitize({ sessions: [{ id: 's', day: TODAY, minutes: 99999 }] }, TODAY).sessions.length, 0);
});
test('a session that ended yesterday counts, and is paid, for yesterday', () => {
  const s = startSession(state({ quests: [quest('m', { type: 'meditation', target: 10 })] }), { id: 's1', kind: 'meditation', title: 'Calm', steps: stepsFor({ name: 'Calm', minutes: 10 }) }, at(23, 40)), saved = finishSession(s, { minutes: 10, count: true }, at(23, 40) + 500 * MIN);
  assert.equal(saved.sessions[0].day, TODAY); assert.equal(saved.completions.m[TODAY].minutes, 10); assert.ok(saved.ledger.some((e) => e.day === TODAY && e.source === 'meditation' && e.xp > 0));
});
