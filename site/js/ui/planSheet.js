import { EXERCISES, exercise } from '../data/exercises.js';
import { weekOf } from '../domain/plan.js';
import { filterExercises } from '../domain/workoutFilter.js';
import { newId } from '../storage/schema.js';
import { $, chips, esc } from './common.js';
import { openSheet } from './sheets.js';

const GROUPS = { squat: 'Legs', hinge: 'Hips', push: 'Push', pull: 'Pull', arms: 'Arms', calf: 'Calves', core: 'Core' };
const LEVEL = { intermediate: ', some experience', advanced: ', experienced only' };

/** Edits one day of the week. Everything can change. Exercises that load a reported painful area aren't offered. */
export function daySheet({ store, undoable }, { index }) {
  const { state } = store, week = weekOf(EXERCISES, state), day = week[index] ?? { id: newId(), title: 'My workout', place: state.profile.place === 'gym' ? 'gym' : 'home', items: [] }, isNew = !week[index];
  const painful = new Set(filterExercises(EXERCISES, state.profile).injury.map((x) => x.exercise.id));
  const options = (chosen) => `${Object.entries(GROUPS).map(([id, name]) => `<optgroup label="${name}">${EXERCISES.filter((x) => x.pattern === id && (!painful.has(x.id) || x.id === chosen)).map((x) => `<option value="${x.id}" ${x.id === chosen ? 'selected' : ''}>${esc(x.name)}${LEVEL[x.level] ?? ''}${x.gymOnly ? ', gym' : ''}${painful.has(x.id) ? ', left out because of pain' : ''}</option>`).join('')}</optgroup>`).join('')}
    <optgroup label="Your own">${state.own.map((x) => `<option value="${esc(x.id)}" ${x.id === chosen ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="new">Add your own…</option></optgroup>`;
  const row = (x) => `<li class="plan-row"><div class="row"><label class="field grow"><span>Exercise</span><select name="exercise">${options(x.exerciseId)}</select></label><button type="button" class="icon" data-up aria-label="Move up">↑</button><button type="button" class="icon" data-gone aria-label="Remove exercise">×</button></div>
    <label class="field" data-own hidden><span>Name of the exercise</span><input name="own" maxlength="60" autocomplete="off"></label>
    <div class="three"><label class="field"><span>Sets</span><input name="sets" inputmode="numeric" value="${x.sets}"></label><label class="field"><span>Reps or time</span><input name="reps" maxlength="20" value="${esc(x.reps)}"></label><label class="field"><span>Rest (sec)</span><input name="rest" inputmode="numeric" value="${x.rest}"></label></div></li>`;
  const form = openSheet(isNew ? 'New day' : 'Edit this day', `<label class="field"><span>Name</span><input name="title" maxlength="60" autocomplete="off" value="${esc(day.title)}"></label>
    <fieldset><legend>Where</legend>${chips('place', { gym: 'Gym', home: 'Home' }, day.place)}</fieldset><ul class="plain" data-rows>${day.items.map(row).join('')}</ul><div><button type="button" class="btn" data-more>Add an exercise</button></div>
    <p class="muted small">SWARTHH can't check your own exercises against painful areas. Stop if anything hurts.</p>`, (data) => {
    const own = [], items = [];
    for (const li of form.querySelectorAll('.plan-row')) {
      const get = (n) => li.querySelector(`[name="${n}"]`).value.trim(), sets = Number(get('sets')), rest = Number(get('rest') || 0);
      let exerciseId = get('exercise');
      if (exerciseId === 'new') { const name = get('own'); if (!name) return 'Give your own exercise a name.'; exerciseId = `own-${newId()}`; own.push({ id: exerciseId, name }); }
      if (!(Number.isInteger(sets) && sets >= 1 && sets <= 10)) return 'Enter 1 to 10 sets.';
      if (!(Number.isInteger(rest) && rest >= 0 && rest <= 600)) return 'Enter 0 to 600 seconds of rest.';
      if (!get('reps')) return 'Enter the reps or the time, like 10 or 30 sec.';
      if (items.some((x) => x.exerciseId === exerciseId)) return 'Each exercise can be in a day only once. Change its sets instead.';
      items.push({ exerciseId, sets, reps: get('reps'), rest });
    }
    if (!items.length) return 'Add at least one exercise.';
    if (items.length > 15) return 'Keep a day to 15 exercises at most.';
    const next = { id: day.id, title: data.get('title').trim() || 'Workout', place: data.get('place'), items };
    undoable((s) => { const days = weekOf(EXERCISES, s).map(({ id, title, place, items: list }) => ({ id, title, place, items: list })); return { ...s, own: [...s.own, ...own], routine: { days: (isNew ? [...days, next] : days.map((d) => (d.id === next.id ? next : d))).filter((d) => d.items.length) } }; }, isNew ? 'Day added' : 'Day changed');
  }, { remove: !isNew && week.length > 1 ? 'Delete this day' : '' });
  const rows = $('[data-rows]', form);
  form.addEventListener('click', (e) => {
    const li = e.target.closest('.plan-row');
    if (e.target.closest('[data-more]')) { const used = new Set([...form.querySelectorAll('[name="exercise"]')].map((x) => x.value)), free = filterExercises(EXERCISES, { ...state.profile, place: form.elements.place.value }).allowed.find((x) => !used.has(x.id)); rows.insertAdjacentHTML('beforeend', row({ exerciseId: free?.id ?? 'new', sets: 3, reps: '10', rest: 60 })); rows.lastElementChild.querySelector('select').focus(); own(rows.lastElementChild); }
    if (e.target.closest('[data-gone]')) li.remove();
    if (e.target.closest('[data-up]')) { li.previousElementSibling?.before(li); e.target.closest('[data-up]').focus(); }
    if (e.target.closest('[data-remove]')) { $('#sheet').close(); undoable((s) => ({ ...s, routine: { days: weekOf(EXERCISES, s).filter((d) => d.id !== day.id).map(({ id, title, place, items }) => ({ id, title, place, items })) } }), 'Day deleted'); }
  });
  const own = (li) => { const mine = li.querySelector('select').value === 'new'; li.querySelector('[data-own]').hidden = !mine; };
  form.addEventListener('change', (e) => { if (e.target.name === 'exercise') { own(e.target.closest('.plan-row')); if (e.target.value === 'new') e.target.closest('.plan-row').querySelector('[name="own"]').focus(); } });
}
export const nameOf = (state, id) => exercise(id)?.name ?? state.own.find((x) => x.id === id)?.name ?? 'Exercise';
