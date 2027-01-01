import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TODAY, done, quest, state } from './helpers.mjs';
import { CHALLENGES } from '../site/js/data/challenges.js';
import { LENGTHS, MOST_ACTIVE, MOST_CHALLENGES, cleanName, daysDone, earlier, ideaFor, isFinished, linkFor, messageFor, openToday, problemWith, readInvite, startChallenge, stopChallenge, tickChallenge } from '../site/js/domain/challenges.js';
import { advance } from '../site/js/domain/game.js';
import { addDays } from '../site/js/domain/dates.js';
import { changesBetween, reverse } from '../site/js/domain/undo.js';
import { habitRewards, xpOn } from '../site/js/domain/xpEngine.js';
import { migrate } from '../site/js/storage/migrations.js';
import { hasData, sanitize } from '../site/js/storage/schema.js';

const day = (n) => addDays(TODAY, n), begin = (s, c, id = 'c') => startChallenge(s, { id, kind: 'read', days: 3, ...c }, TODAY);
test('a challenge counts days at the user\'s own pace, and a missed day changes nothing', () => {
  let s = begin(state()); for (const n of [0, 4, 9]) { assert.equal(isFinished(s.challenges[0]), false); s = tickChallenge(s, 'c', day(n)); }
  assert.equal(isFinished(s.challenges[0]), true); assert.equal(openToday(s, day(9)).length, 1, 'the last tick can still be taken back today'); assert.equal(openToday(s, day(10)).length, 0); assert.equal(earlier(s, day(10)).length, 1);
  assert.equal(daysDone(tickChallenge(s, 'c', day(9)).challenges[0]), 2);
});
test('the idea stays the same while today is ticked, and is a new one on the next day', () => {
  const s = begin(state()), ticked = tickChallenge(s, 'c', TODAY), c = ticked.challenges[0]; assert.equal(ideaFor(s.challenges[0], TODAY), ideaFor(c, TODAY)); assert.notEqual(ideaFor(c, day(1)), ideaFor(c, TODAY));
  for (const x of Object.values(CHALLENGES)) { assert.equal(new Set(x.ideas).size, 7); assert.doesNotMatch(x.ideas.join(' ') + x.about, /weight|slim|fat|ugly|calorie/i); }
});
test('challenges and habits share three rewards a day, and ticking again and again earns nothing extra', () => {
  const quests = ['a', 'b'].map((id) => quest(id)); let s = state({ quests, completions: { a: done(TODAY), b: done(TODAY) } });
  s = advance(begin(begin(s, {}, 'c'), { kind: 'tidy' }, 'd'), TODAY); assert.equal(xpOn(s, TODAY, 'habit'), 20);
  for (const id of ['c', 'd', 'c', 'c', 'd', 'd']) s = advance(tickChallenge(s, id, TODAY), TODAY);
  assert.equal(xpOn(s, TODAY, 'habit'), 30); assert.deepEqual(habitRewards(s, TODAY), { done: 4, earned: 3, left: 0 });
});
test('stopping keeps the days that were done, and every step can be undone', () => {
  const s = begin(state()), ticked = tickChallenge(s, 'c', TODAY), stopped = stopChallenge(ticked, 'c', TODAY); assert.equal(stopChallenge(s, 'c', TODAY).challenges.length, 0); assert.equal(stopped.challenges[0].ended, TODAY); assert.equal(openToday(stopped, TODAY).length, 0);
  assert.equal(xpOn(advance(stopped, TODAY), TODAY, 'habit'), 10); for (const [a, b] of [[state(), s], [s, ticked], [ticked, stopped]]) assert.deepEqual(reverse(b, changesBetween(a, b)).state.challenges, a.challenges);
});
test('what can not start is explained', () => {
  const s = begin(state()); assert.match(problemWith(s, { kind: 'read', name: '', days: 7 }), /already doing/); assert.match(problemWith(s, { kind: 'own', name: ' ', days: 7 }), /Write what/); assert.match(problemWith(s, { kind: 'move', name: '', days: 8 }), /number of days/); assert.equal(problemWith(s, { kind: 'move', name: '', days: 7 }), null);
  let full = state(); for (let i = 0; i < MOST_ACTIVE; i++) full = begin(full, { kind: 'own', name: `n${i}` }, `o${i}`); assert.match(problemWith(full, { kind: 'move', name: '', days: 7 }), /Finish or stop/);
});
test('an invitation survives the link, and a broken or strange one is refused', () => {
  const site = 'https://example.org/app/', back = (c) => readInvite(linkFor(c, site).split('/').at(-1));
  for (const kind of Object.keys(CHALLENGES)) for (const days of LENGTHS) assert.deepEqual(back({ kind, name: '', days }), { kind, name: '', days });
  for (const name of ['Guitar (10 min)!', 'पढ़ाई करना', 'a/b#c?d&e-f_g~', '<b>x</b>', '100% "me"']) { const link = linkFor({ kind: 'own', name, days: 7 }, site); assert.match(link, /[A-Za-z0-9]$/); assert.deepEqual(back({ kind: 'own', name, days: 7 }), { kind: 'own', name, days: 7 }); }
  for (const bad of ['', 'read', 'read-8', 'read-7-x', 'own-7', 'own-7-%', 'own-7-%20', 'constructor-7', '__proto__-7', 'READ-7']) assert.equal(readInvite(bad), null, bad);
  assert.equal(readInvite(`own-7-${'x'.repeat(500)}`).name.length, 40); assert.doesNotMatch(messageFor({ kind: 'read', days: 7, name: '' }), /undefined/);
});
test('a name never keeps half an emoji or invisible signs, and Hindi and joined emoji stay whole', () => {
  const long = `${'a'.repeat(39)}😀`, got = readInvite(`own-7-${encodeURIComponent(long)}`); assert.equal(got.name, 'a'.repeat(39)); assert.ok(linkFor({ kind: 'own', ...got }, 'x'));
  for (const same of ['पढ़ाई करना', 'क्‍ष', '👨‍👩‍👧 time', 'Guitar 10 min']) assert.equal(cleanName(same), same);
  assert.equal(cleanName('\u202Eabc\u0000'), 'abc'); for (const empty of ['\u200B', '\u200D', ' \n ']) assert.equal(cleanName(empty), ''); assert.equal(readInvite('own-7-%E2%80%8B'), null);
  assert.ok(linkFor(sanitize({ ...state(), challenges: [{ ...begin(state()).challenges[0], kind: 'own', name: 'x\uD83D' }] }, TODAY).challenges[0], 'x'));
});
test('a full list is explained, and nothing old is dropped to make room', () => {
  const s = { ...state(), challenges: Array.from({ length: MOST_CHALLENGES }, (_, i) => ({ ...begin(state()).challenges[0], id: `c${i}`, ended: i ? TODAY : null })) };
  assert.match(problemWith(s, { kind: 'move', name: '', days: 7 }), /list is full/); assert.equal(sanitize(s, TODAY).challenges.length, MOST_CHALLENGES);
});
test('data from version 7 gets no challenges and loses nothing, and broken ones are dropped', () => {
  const { challenges, ...old } = state({ quests: [quest('a')], completions: { a: done(TODAY) } }); old.version = 7;
  const next = sanitize(migrate(old, TODAY), TODAY); assert.equal(next.version, 8); assert.deepEqual(next.challenges, []); assert.deepEqual(next.completions, old.completions);
  const good = tickChallenge(begin(state()), 'c', TODAY).challenges[0], mixed = sanitize({ ...state(), challenges: [good, { ...good, id: 'x', kind: 'fly' }, { ...good, id: 'y', days: 5 }, { ...good, id: 'z', kind: 'own' }, null, { ...good, id: 'w', done: { soon: true, [TODAY]: 'yes' } }] }, TODAY);
  assert.deepEqual(mixed.challenges, [good, { ...good, id: 'w', done: {} }]); assert.equal(hasData(begin(state())), true);
});
