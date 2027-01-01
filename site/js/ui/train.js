import { EXERCISES, exercise } from '../data/exercises.js';
import { canFinish, filterExercises, plannedSets } from '../domain/workoutFilter.js';
import { minutesOf, nextSession, weekOf, whyPlan } from '../domain/plan.js';
import { nameOf } from './planSheet.js';
import { RECOVERY_TEXT, recovery } from '../domain/healthEngine.js';
import { shown, unitName, withUnit } from '../domain/units.js';
import { XP } from '../domain/xpEngine.js';
import { OPTIONS } from '../storage/schema.js';
import { elapsed } from '../domain/clock.js';
import { currentOf, workoutBar } from './workout.js';
import { clockText } from './timer.js';
import { goodToKnow } from './learn.js';
import { button, dateText, dayText, esc, plural } from './common.js';

const PATTERN = { squat: 'leg', push: 'pushing', hinge: 'hip', pull: 'pulling', core: 'core', calf: 'calf', arms: 'arm' };
const joints = (xs) => new Intl.ListFormat('en-GB').format(xs.map((j) => OPTIONS.injuries[j].toLowerCase()));
const lastSet = (state, id) => state.workoutLogs.toReversed().flatMap((l) => l.sets.filter((s) => s.exerciseId === id).toReversed())[0];
/** An exercise the user added has no instructions or source, and is treated like any other in the log. */
const lookup = (state, id) => exercise(id) ?? (state.own.some((x) => x.id === id) ? { id, name: nameOf(state, id), loaded: true, hold: false, own: true } : null);
const how = (x) => (x.own ? '<p class="muted small">Your own exercise. SWARTHH has no instructions for it.</p>' : `<details id="how-${x.id}"><summary>How to do it</summary><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
  <div><h4>Common mistakes</h4>${x.mistakes.length ? `<ul>${x.mistakes.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '<p class="muted">The source lists none.</p>'}</div>
  <p class="small"><a href="${esc(x.source.url)}" target="_blank" rel="noopener noreferrer">Source: ${esc(x.source.name)}</a><br><span class="muted">Last verified ${dateText(x.lastVerified, { day: 'numeric', month: 'long', year: 'numeric' })}</span></p></details>`);
const target = (p) => `${plural(p.sets, 'set')} of ${esc(p.reps)}, rest ${p.rest} sec`;
const DISCLAIMER = '<p class="muted small full">General fitness information, not medical advice. Stop if something hurts. Check with a doctor before starting if you have a health condition.</p>';

function injuryNote(hidden, profile) {
  if (!profile.injuries.length) return '';
  return `<section class="card alert full stack"><p><strong>${plural(hidden.length, 'exercise')} hidden</strong> because of your ${joints(profile.injuries)}. Please have a doctor or physiotherapist check it before you train. The rest may still not be right for you.</p>
    ${hidden.length ? `<details id="hidden"><summary>See what's hidden</summary><ul>${hidden.map((h) => `<li>${esc(h.exercise.name)} (${joints(h.joints)})</li>`).join('')}</ul></details>` : ''}</section>`;
}
function logger(state, x, p, now) {
  const sets = state.workout.sets.filter((s) => s.exerciseId === x.id), last = sets.at(-1) ?? lastSet(state, x.id);
  return `${sets.length ? `<ol class="sets num">${sets.map((s, i) => `<li>${s.reps} ${x.hold ? 'sec' : 'reps'}${s.weight ? ` × ${withUnit('weight', s.weight, state.settings.units)}` : ''}${i === sets.length - 1 ? ` <button class="link small" data-do="undoSet" data-id="${x.id}" data-k="u${x.id}" aria-label="Remove last set, ${esc(x.name)}">Remove</button>` : ''}</li>`).join('')}</ol>` : ''}
    ${x.hold ? `<div class="row start">${state.workout.timed?.exerciseId === x.id ? `<b class="num" data-hold>${clockText(elapsed(state.workout.timed, now))}</b>${button('Stop', 'holdStop', { data: { id: x.id }, cls: 'accent', key: `h${x.id}` })}` : button('Time this hold', 'holdStart', { data: { id: x.id }, key: `h${x.id}` })}</div>` : ''}
    <form class="log" data-log="${x.id}"><label class="field"><span>${x.hold ? 'Seconds' : 'Reps'}</span><input id="reps-${x.id}" data-keep name="reps" inputmode="numeric" autocomplete="off" value="${last?.reps ?? ''}"></label>
    ${x.loaded ? `<label class="field"><span>Weight (${unitName('weight', state.settings.units)})</span><input id="kg-${x.id}" data-keep name="weight" inputmode="decimal" autocomplete="off" value="${shown('weight', last?.weight, state.settings.units) || ''}"></label>` : ''}
    <button class="btn ${sets.length < p.sets ? 'accent' : ''}" data-k="l${x.id}">${sets.length < p.sets ? `Log set ${sets.length + 1}` : 'Extra set'}</button></form>`;
}
const logs = (state, today, from, to) => `<ul class="list">${state.workoutLogs.toReversed().slice(from, to).map((l) => {
  const by = Map.groupBy ? Map.groupBy(l.sets, (s) => s.exerciseId) : l.sets.reduce((m, s) => m.set(s.exerciseId, [...(m.get(s.exerciseId) ?? []), s]), new Map());
  return `<li class="pad"><details id="log-${esc(l.id)}"><summary class="row"><span>${dayText(l.day, today)}, ${esc(l.title)}</span><span class="muted num">${plural(l.sets.length, 'set')}${l.minutes ? `, ${l.minutes} min` : ''}</span></summary><ul class="plain">${[...by].map(([id, sets]) => `<li>${esc(nameOf(state, id))}<br><span class="muted small num">${sets.map((s) => (s.weight ? `${s.reps} × ${withUnit('weight', s.weight, state.settings.units)}` : s.reps)).join(', ')}</span></li>`).join('')}</ul></details></li>`; }).join('')}</ul>`;
const history = (state, today) => `<section class="stack full"><h2>History</h2>${state.workoutLogs.length ? `${logs(state, today, 0, 6)}${state.workoutLogs.length > 6 ? `<details id="older-logs"><summary>Show earlier workouts</summary>${logs(state, today, 6, 30)}</details>` : ''}` : '<p class="muted">Finished workouts appear here.</p>'}</section>`;

/** What changed in an open workout after an injury was reported, in plain words and without promises. */
function swapNote(state, workout, profile) {
  if (!workout.swaps.length) return '';
  const name = (id) => esc(nameOf(state, id));
  return `<section class="card alert full stack" id="swaps"><p><strong>This workout changed because you reported pain or an injury.</strong></p>
    <ul>${workout.swaps.map((x) => `<li>${name(x.out)} was removed (${joints(x.joints)})${x.in ? `. You could try ${name(x.in)} instead` : ', with no replacement in the catalog'}.</li>`).join('')}</ul>
    ${workout.plan.length ? '' : '<p><strong>Nothing suitable is left in this workout, so please stop here.</strong> A doctor or physiotherapist can tell you what to do next.</p>'}
    <p class="small">SWARTHH can't diagnose an injury or tell whether any exercise is safe for you, including the replacements. Stop if anything hurts, and get ${profile.injuries.length ? `your ${joints(profile.injuries)}` : 'it'} checked before you train.${workout.sets.length ? ' Sets you already logged are kept.' : ''}</p></section>`;
}
export function trainScreen({ state, today, now, trainAt }) {
  const profile = state.profile;
  if (!profile) return `<h1 class="full">Train</h1><section class="card stack full"><h2>Tell us what fits you</h2><p>Your goal, equipment and any injuries decide which exercises you see. A few questions are enough for a first plan, and you can change all of it.</p><div class="row wrap start">${button('Build my plan', 'intro', { cls: 'accent' })}${button('Fill in the details myself', 'profile')}</div></section>${DISCLAIMER}`;
  const sorted = filterExercises(EXERCISES, profile), note = injuryNote(sorted.injury, profile);
  if (state.workout) {
    const w = state.workout, need = Math.max(1, Math.ceil(plannedSets(w.plan) / 2));
    return `<header class="full row"><h1>${esc(w.title)}</h1><span class="muted num">${w.sets.length} of ${plannedSets(w.plan)} sets</span></header>${workoutBar(state, now)}${swapNote(state, w, profile)}${note}
      ${w.plan.map((p) => { const x = lookup(state, p.exerciseId); const here = p === currentOf(w); return x ? `<section class="card stack ${here ? 'here' : ''}" id="do-${x.id}" ${here ? 'aria-current="step"' : ''}><div><h2>${esc(x.name)}</h2><p class="muted small num">${here ? '<strong>Now.</strong> ' : ''}${target(p)}</p></div>${logger(state, x, p, now)}${how(x)}</section>` : ''; }).join('')}
      <div class="stack full">${button(`Finish workout, +${XP.workout} XP`, 'finishWorkout', { cls: 'accent wide', attrs: canFinish(w) ? '' : 'disabled' })}
      ${canFinish(w) ? '' : w.plan.length ? `<p class="muted small">Log at least ${need} sets to finish.</p>` : ''}${button('Discard workout', 'discardWorkout', { cls: 'wide danger' })}</div>${DISCLAIMER}`;
  }
  const ready = recovery(state, today), hybrid = profile.place === 'hybrid', next = nextSession(EXERCISES, state, hybrid ? trainAt : null), doneToday = state.workoutLogs.some((l) => l.day === today), week = weekOf(EXERCISES, state), finished = state.workoutLogs.length;
  return `<header class="full row"><h1>Train</h1>${button('Edit details', 'profile')}</header>
    <p class="muted full">${OPTIONS.goal[profile.goal]}, ${OPTIONS.experience[profile.experience].toLowerCase()}, ${{ gym: 'at the gym', home: 'at home', hybrid: 'at the gym and at home' }[profile.place]}, ${plural(profile.daysPerWeek, 'day')} a week</p>
    ${profile.caution ? '<p class="card alert full">You told us a doctor asked you to be careful, or that moving makes you dizzy or hurts your chest. Please get a doctor\'s OK before you train.</p>' : ''}
    ${profile.age !== null && profile.age < 18 ? '<p class="card full">If you are under 18, learn these with a trained adult watching.</p>' : ''}${note}
    ${ready.status === 'rest' ? `<section class="card alert full" id="recover"><p><strong>A rest day is a good idea.</strong> ${RECOVERY_TEXT[ready.reason](ready)} You can still train if you feel well.</p></section>` : ''}
    ${hybrid ? `<div class="full row wrap start" role="group" aria-label="Where are you today?"><strong>Where are you today?</strong>${['gym', 'home'].map((x) => button(OPTIONS.place[x], 'trainAt', { data: { place: x }, key: `at-${x}`, attrs: `aria-pressed="${next.place === x}"` })).join('')}</div>` : ''}
    ${next.plan.length ? `<section class="stack full"><div class="row wrap"><div><h2>Next: ${esc(next.title)}</h2><p class="muted">${doneToday ? "You've earned today's workout XP. Extra sessions are logged without XP." : `${plural(plannedSets(next.plan), 'set')}, about ${minutesOf(next.plan)} minutes`}</p></div>${button('Start workout', 'startWorkout', { cls: ready.status === 'rest' ? '' : 'accent' })}</div>
      ${next.missing.length ? `<p class="muted small">No ${next.missing.map((m) => PATTERN[m]).join(' or ')} exercise fits your details, so it is left out.${profile.place !== 'gym' && !profile.equipment.some((e) => e === 'band' || e === 'dumbbells') ? ' A resistance band or dumbbells would add more choice.' : ''}</p>` : ''}
      ${next.swaps.length ? `<p class="card alert">${next.swaps.map((x) => `${esc(nameOf(state, x.out))} is left out because of your ${joints(x.joints)}${x.in ? `, and ${esc(nameOf(state, x.in))} takes its place` : ''}.`).join(' ')}</p>` : ''}</section>
      ${next.plan.map((p) => { const x = lookup(state, p.exerciseId); return x ? `<section class="card stack"><div><h2>${esc(x.name)}</h2><p class="muted small num">${target(p)}</p></div>${how(x)}</section>` : ''; }).join('')}`
    : '<section class="card full"><p>No exercise in the catalog fits these details. A doctor or physiotherapist can suggest movements for you.</p></section>'}
    <section class="card stack full" id="week"><div class="row wrap"><h2>Your week</h2><span class="muted small">${state.routine ? 'Edited by you' : 'Suggested for you'}</span></div>
      <ul class="plain">${week.map((d, i) => `<li class="row"><div class="grow"><strong>${esc(d.title)}</strong> <span class="muted small">${d.place}${i === finished % week.length ? ', next' : ''}</span><br><span class="muted small">${d.items.map((x) => esc(nameOf(state, x.exerciseId))).join(', ') || 'Nothing suitable'}</span></div>${button('Edit', 'planDay', { data: { index: i }, key: `day${i}`, attrs: `aria-label="Edit day ${i + 1}, ${esc(d.title)}"` })}</li>`).join('')}</ul>
      <div class="row wrap start">${week.length < 7 ? button('Add a day', 'planDay', { data: { index: week.length }, key: 'dayNew' }) : ''}${state.routine ? button('Use a new suggestion', 'planReset') : ''}</div>
      <details id="why-plan"><summary>Why this plan</summary>${state.routine ? '<p>You edited this week, so it stays as you made it. Painful areas are still checked before every workout.</p>' : `<ul>${whyPlan(profile, finished).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}</details></section>
    <section class="card full row wrap" id="other-moves"><div class="grow"><h2>Running, walking, cycling, yoga</h2><p class="muted small">Time them and add the distance yourself.</p></div><a class="btn" href="#timer">Open the timer</a></section>
    ${history(state, today)}${goodToKnow('train')}${DISCLAIMER}`;
}
