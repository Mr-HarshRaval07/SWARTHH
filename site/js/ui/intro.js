import { EXERCISES, exercise } from '../data/exercises.js';
import { bmi } from '../domain/healthEngine.js';
import { WORKOUT_DAYS, experienceFrom, suggestedWeek, whyPlan } from '../domain/plan.js';
import { shown, stored, unitName } from '../domain/units.js';
import { LIMITS, OPTIONS, PERSON, cleanPerson, cleanProfile, newId } from '../storage/schema.js';
import { $, chips, esc, plural, freeToast } from './common.js';

const el = $('#sheet'), EVERY = [1, 2, 3, 4, 5, 6, 7];
const field = (name, label, value, attrs = '') => `<label class="field"><span>${label}</span><input name="${name}" autocomplete="off" value="${esc(value ?? '')}" ${attrs}></label>`;
/** Small quests that match the answers. The user unticks what they don't want. */
function starterQuests(focus, profile) {
  const list = [];
  if (profile) list.push({ name: 'Workout', type: 'workout', target: 10, days: WORKOUT_DAYS[profile.daysPerWeek] });
  list.push({ body: { name: 'Drink water', type: 'count', target: 6, unit: 'glasses' }, mind: { name: 'Read', type: 'reading', target: 15 }, money: { name: "Write down today's spending", type: 'habit' }, routine: { name: 'Plan tomorrow', type: 'habit' } }[focus] ?? { name: 'Read', type: 'reading', target: 15 });
  list.push({ name: 'Two quiet minutes', type: 'meditation', target: 2 }, { name: 'Tidy one small thing', type: 'habit' });
  return list;
}

/** One question at a time. Everything except the last tap can be skipped, and going back keeps every answer. */
export function introSheet({ store, today, undoable }) {
  const { person, profile, quests, settings } = store.state, p = profile ?? cleanProfile({}), units = settings.units, first = !quests.length;
  const steps = [
    ['name', 'What should we call you?', field('name', 'Your name or a nickname', person.name, 'maxlength="40"')],
    ['focus', 'What do you want to build first?', chips('focus', PERSON.focus, person.focus)],
    ['barrier', 'What usually gets in your way?', `${chips('barrier', PERSON.barrier, person.barrier)}<p class="muted small">SWARTHH picks its words to match.</p>`],
    ['minutes', 'How much time do you really have for yourself each day?', chips('minutes', PERSON.minutes, String(person.minutes))],
    ['train', 'Where would you like to train?', chips('place', { ...OPTIONS.place, none: 'No workouts for now' }, profile ? p.place : null)],
    ['history', 'How much have you exercised lately?', chips('history', OPTIONS.history, p.history), 'body'],
    ['equipment', 'What do you have at home?', `${chips('equipment', OPTIONS.equipment, p.equipment, 'checkbox')}<p class="muted small">Nothing is fine too. Many exercises need no equipment.</p>`, 'home'],
    ['goal', 'What should your workouts do for you?', chips('goal', OPTIONS.goal, profile ? p.goal : 'active'), 'body'],
    ['days', 'How often, and how long?', `<fieldset><legend>Days a week</legend>${chips('daysPerWeek', { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, String(p.daysPerWeek))}</fieldset><fieldset><legend>Time for each workout</legend>${chips('sessionMinutes', OPTIONS.sessionMinutes, String(p.sessionMinutes ?? 30))}</fieldset>`, 'body'],
    ['pain', 'Does anything hurt?', `${chips('injuries', OPTIONS.injuries, p.injuries, 'checkbox')}<label class="check"><input type="checkbox" name="caution" value="1" ${p.caution ? 'checked' : ''}><span>A doctor told me to be careful with exercise, or I get chest pain or dizziness when I move</span></label>`, 'body'],
    ['size', 'A few numbers, if you like', `<div class="three">${field('age', 'Age', p.age, 'inputmode="numeric"')}${field('height', `Height (${unitName('height', units)})`, shown('height', p.height, units), 'inputmode="decimal"')}${field('weight', `Weight (${unitName('weight', units)})`, shown('weight', p.weight, units), 'inputmode="decimal"')}</div><p class="muted small">Optional. For adults they give a BMI, which can only make your first plan gentler. They stay on this device, and the learning models never see them.</p>`, 'body'],
    ['style', 'How should SWARTHH talk to you?', chips('style', PERSON.style, person.style)],
    ['plan', 'Your starting plan', '<div class="stack" data-plan></div>'],
  ];
  freeToast(el);
  el.innerHTML = `<form novalidate class="intro"><div class="row"><p class="muted small num" data-count></p><button type="button" class="link" data-close>Close</button></div><div class="meter"><i></i></div>
    ${steps.map(([id, title, body]) => `<section class="stack" data-step="${id}" role="group" aria-labelledby="intro-${id}" hidden><h2 tabindex="-1" id="intro-${id}">${title}</h2>${body}</section>`).join('')}<p class="error" role="alert"></p>
    <div class="row"><button type="button" class="btn" data-back>Back</button><button class="btn accent" data-next>Next</button></div></form>`;
  const form = $('form', el), data = () => new FormData(form), error = $('.error', form);
  let at = 0;
  const trains = () => { const x = data().get('place'); return x && x !== 'none'; };
  const list = () => steps.filter(([, , , when]) => !when || (trains() && (when === 'body' || data().get('place') !== 'gym')));
  /** Reads the size boxes. Returns an error sentence or the numbers. */
  function sizes() {
    const out = {};
    for (const k of ['age', 'height', 'weight']) {
      const typed = data().get(k).trim(), n = Number(typed.replace(',', '.')), before = k === 'age' ? p[k] : shown(k, p[k], units), value = k === 'age' || n === before ? (n === before ? p[k] : n) : stored(k, n, units), limit = (v) => (k === 'age' ? v : Math.round(shown(k, v, units)));
      if (typed && !(value >= LIMITS[k][0] && value <= LIMITS[k][1])) return `Enter ${k === 'age' ? 'an age' : `a ${k}`} from ${limit(LIMITS[k][0])} to ${limit(LIMITS[k][1])}, or leave it empty.`;
      out[k] = typed ? value : null;
    }
    return out;
  }
  function readProfile() {
    if (!trains()) return null;
    const d = data(), size = sizes(), history = d.get('history');
    return cleanProfile({ ...p, ...(typeof size === 'string' ? {} : size), place: d.get('place'), history, experience: history && history !== p.history ? experienceFrom(history) : p.experience, equipment: d.getAll('equipment'), goal: d.get('goal'), daysPerWeek: Number(d.get('daysPerWeek')), sessionMinutes: Number(d.get('sessionMinutes')), injuries: d.getAll('injuries'), caution: d.get('caution') === '1' });
  }
  let offered = [];
  function showPlan() {
    const next = readProfile(), week = next && suggestedWeek(EXERCISES, next, store.state.workoutLogs.length), b = next && bmi(next), edited = !!store.state.routine;
    offered = first ? starterQuests(data().get('focus'), next) : [];
    $('[data-plan]', form).innerHTML = `${next ? `${next.caution ? '<p class="card alert">Please talk to a doctor before you start. Chest pain, fainting or strong dizziness is a reason to stop at once and get help.</p>' : ''}
      ${week.some((d) => d.items.length) ? `<ul class="plain">${week.map((d, i) => `<li class="card"><strong>Day ${i + 1}: ${esc(d.title)}</strong> <span class="muted small">${d.place === 'gym' ? 'gym' : 'home'}</span><br><span class="small">${d.items.map((x) => `${esc(exercise(x.exerciseId).name)} ${x.sets} × ${esc(x.reps)}`).join(', ')}</span></li>`).join('')}</ul>` : '<p class="card alert">No exercise in the catalog fits these answers. A doctor or physiotherapist can suggest movements for you.</p>'}
      <details id="intro-why"><summary>Why this plan</summary><ul>${whyPlan(next, store.state.workoutLogs.length).map((x) => `<li>${esc(x)}</li>`).join('')}${b.status === 'adult' ? `<li>Your BMI is ${b.value}. It is a rough guide and says nothing about how fit you are.</li>` : ''}</ul></details>
      <p class="muted small">${edited ? 'You have edited your own week, and it stays as it is.' : 'You can change every day, exercise, set and rest under Train.'}</p>` : '<p>No workouts for now. You can add them under Train at any time.</p>'}
      ${offered.length ? `<fieldset><legend>Start with these small quests</legend>${offered.map((q, i) => `<label class="check"><input type="checkbox" name="quest" value="${i}" checked><span>${esc(q.name)} <span class="muted small">${q.days ? plural(q.days.length, 'day') + ' a week' : 'every day'}${q.unit ? `, ${q.target} ${q.unit}` : ['reading', 'meditation'].includes(q.type) ? `, ${q.target} min` : ''}</span></span></label>`).join('')}</fieldset>` : ''}`;
  }
  function show(focus = true) {
    const now = list(), [id] = now[at];
    for (const s of form.querySelectorAll('[data-step]')) s.hidden = s.dataset.step !== id;
    error.textContent = ''; $('[data-count]', form).textContent = `${at + 1} of ${now.length}`; $('.meter i', form).style.width = `${((at + 1) / now.length) * 100}%`;
    $('[data-back]', form).hidden = at === 0;
    const answered = () => { const s = form.querySelector(`[data-step="${id}"]`), boxes = [...s.querySelectorAll('input')]; return boxes.some((x) => (['radio', 'checkbox'].includes(x.type) ? x.checked : x.value.trim())); };
    el.setAttribute('aria-labelledby', `intro-${id}`);
    if (id === 'plan') showPlan();
    const label = () => { $('[data-next]', form).textContent = id === 'plan' ? 'Start' : answered() ? 'Next' : 'Skip'; };
    label(); form.oninput = label;
    if (focus) $(`#intro-${id}`, form).focus({ preventScroll: true });
    el.scrollTop = 0;
  }
  $('[data-back]', form).onclick = () => { at--; show(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const now = list();
    if (now[at][0] === 'size') { const bad = sizes(); if (typeof bad === 'string') { error.textContent = bad; return; } }
    if (at < now.length - 1) { at++; show(); return; }
    const d = data(), next = readProfile(), picked = d.getAll('quest').map((i) => offered[i]);
    const me = cleanPerson({ name: d.get('name'), focus: d.get('focus'), barrier: d.get('barrier'), minutes: d.get('minutes'), style: d.get('style'), asked: true });
    el.close();
    undoable((s) => ({ ...s, person: me, profile: next ?? s.profile, quests: [...s.quests, ...picked.map((q) => ({ id: newId(), name: q.name, type: q.type, target: q.target ?? 10, unit: q.unit ?? '', reminder: null, archived: false, resumeDays: null, schedule: [{ from: today, days: q.days ?? EVERY }] }))] }), `${me.name ? `Welcome, ${me.name}` : 'All set'}. One small step today is enough`);
  };
  el.showModal(); show(false);
}
