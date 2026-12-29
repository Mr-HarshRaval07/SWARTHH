import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../site/js/data/exercises.js';
import { experienceFrom, minutesOf, nextSession, starter, suggestedWeek } from '../site/js/domain/plan.js';
import { cheer, goodMemory, isBest, milestones, winsToday } from '../site/js/domain/encourage.js';
import { DAILY_PLAY, addPlay, playLeft } from '../site/js/reset/limit.js';
import { cleanProfile, sanitize } from '../site/js/storage/schema.js';
import { streaks } from '../site/js/domain/streakEngine.js';
import { TODAY, done, quest, state } from './helpers.mjs';

const profile = (extra) => cleanProfile({ age: 30, height: 172, weight: 68, daysPerWeek: 4, goal: 'muscle', experience: 'intermediate', history: 'regular', place: 'hybrid', injuries: [], equipment: ['dumbbells'], ...extra });
const find = (id) => EXERCISES.find((x) => x.id === id), sets = (week) => week.flatMap((d) => d.items).reduce((t, x) => t + x.sets, 0);
const log = (n, day = '2026-12-01') => Array.from({ length: n }, (_, i) => ({ id: 'l' + i, day, title: 'x', sets: [] }));

test('plan: hybrid takes turns, and home days never need a gym', () => {
  const week = suggestedWeek(EXERCISES, profile(), 10); assert.deepEqual(new Set(week.map((d) => d.place)), new Set(['gym', 'home']));
  for (const d of week) { assert.ok(d.items.length); if (d.place === 'home') assert.ok(d.items.every((x) => !find(x.exerciseId).gymOnly)); }
});
test('plan: BMI can only make the start gentler, and never below 20 or underweight aims at weight loss', () => {
  const normal = suggestedWeek(EXERCISES, profile(), 0), heavy = suggestedWeek(EXERCISES, profile({ weight: 120 }), 0), later = suggestedWeek(EXERCISES, profile({ weight: 120 }), 8);
  assert.ok(sets(heavy) < sets(normal)); assert.deepEqual(later.map((d) => d.items), suggestedWeek(EXERCISES, profile(), 8).map((d) => d.items));
  for (const p of [{ age: 17 }, { weight: 50 }]) assert.equal(starter(profile({ goal: 'fat_loss', ...p }), 20).profile.goal, 'active');
  assert.equal(starter(profile({ goal: 'fat_loss' }), 20).profile.goal, 'fat_loss'); assert.equal(experienceFrom('back'), 'beginner');
});
test('plan: every workout fits the time that was given', () => {
  for (const goal of ['muscle', 'strength', 'fat_loss', 'active']) for (const sessionMinutes of [15, 30, 45, 60]) for (const d of suggestedWeek(EXERCISES, profile({ goal, sessionMinutes }), 10)) assert.ok(minutesOf(d.items) <= sessionMinutes, `${goal} ${sessionMinutes}: ${minutesOf(d.items)}`);
});
test('plan: an edited week stays, is checked for pain, and own exercises survive', () => {
  const risky = EXERCISES.find((x) => x.stresses.includes('knee') && !x.gymOnly), items = [{ exerciseId: risky.id, sets: 3, reps: '10', rest: 60 }, { exerciseId: 'own-1', sets: 2, reps: '20', rest: 30 }];
  const raw = { ...state({ profile: profile({ place: 'home' }) }), own: [{ id: 'own-1', name: 'Rope' }, { id: 'bad', name: 'x' }], routine: { days: [{ id: 'a', title: 'Mine', place: 'home', items }] } }, s = sanitize(raw, TODAY);
  assert.deepEqual(s.own, [{ id: 'own-1', name: 'Rope' }]); assert.deepEqual(s.routine.days[0].items, items); assert.deepEqual(nextSession(EXERCISES, s).plan, items);
  const hurt = nextSession(EXERCISES, { ...s, profile: profile({ place: 'home', injuries: ['knee'] }) }); assert.ok(hurt.plan.some((x) => x.exerciseId === 'own-1')); assert.ok(hurt.plan.every((x) => !find(x.exerciseId)?.stresses.includes('knee'))); assert.equal(hurt.swaps[0].out, risky.id);
  assert.equal(sanitize({ ...raw, routine: { days: 'x' } }, TODAY).routine, null);
});
test('plan: a gym day done at home swaps what needs a gym', () => {
  const gym = EXERCISES.filter((x) => x.gymOnly).slice(0, 4).map((x) => ({ exerciseId: x.id, sets: 3, reps: '10', rest: 60 })), s = state({ profile: profile(), routine: { days: [{ id: 'a', title: 'G', place: 'gym', items: gym }] } });
  assert.deepEqual(nextSession(EXERCISES, s).plan, gym); assert.ok(nextSession(EXERCISES, s, 'home').plan.every((x) => !find(x.exerciseId).gymOnly));
});
test('games: one shared daily total with a hard cap, and a fresh start tomorrow', () => {
  let s = state(); assert.equal(playLeft(s, TODAY), DAILY_PLAY); s = addPlay(addPlay(s, TODAY, 60_000), TODAY, 120_000); assert.equal(playLeft(s, TODAY), DAILY_PLAY - 180_000);
  s = addPlay(s, TODAY, 9e9); assert.equal(playLeft(s, TODAY), 0); assert.equal(playLeft(s, '2026-12-31'), DAILY_PLAY); assert.equal(playLeft(addPlay(s, TODAY, -5000), TODAY), 0); assert.equal(playLeft(sanitize(s, TODAY), TODAY), 0);
});
test('encouragement: true wins, kind words, honest milestones', () => {
  const s = state({ quests: [quest('a'), quest('b')], completions: { a: done(TODAY) }, seen: { '2026-12-10': true }, workoutLogs: log(10) });
  assert.deepEqual(winsToday(s, TODAY), ['1 quest done']); assert.match(cheer(s, TODAY), /^Welcome back/); assert.deepEqual(winsToday(state(), TODAY), []);
  for (const barrier of ['time', 'energy', 'bored', 'unsure', null]) for (let d = 10; d < 30; d++) assert.doesNotMatch(cheer(state({ person: { barrier } }), `2026-12-${d}`), /fail|lazy|should have|weak|excuse|shame/i);
  const m = milestones(s, streaks(s, TODAY)), got = (id) => m.find((x) => x.id === id).earned; assert.equal(got('workout-10'), true); assert.equal(got('workout-50'), false); assert.equal(got('back'), false);
  assert.equal(goodMemory(state(), TODAY), null);
  const b = { workoutLogs: [{ sets: [{ exerciseId: 'x', reps: 10, weight: 20 }] }], workout: null }; assert.equal(isBest(b, { exerciseId: 'x', reps: 11, weight: 20 }), true); assert.equal(isBest(b, { exerciseId: 'x', reps: 10, weight: 20 }), false); assert.equal(isBest(b, { exerciseId: 'y', reps: 1, weight: 1 }), false);
});
