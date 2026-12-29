import { CATEGORIES, editable, parseAmount } from '../domain/budgetEngine.js';
import { WEEKDAYS, isDay, monthOf } from '../domain/dates.js';
import { suggestCategory } from '../domain/mlModels.js';
import { daysOn, isTimed, reschedule } from '../domain/quests.js';
import { LIMITS, OPTIONS, cleanProfile, isTime, newId } from '../storage/schema.js';
import { $, badge, chips, esc } from './common.js';

const el = $('#sheet');
el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) el.close(); });
/** onSubmit returns an error to show, or nothing to close the sheet. */
export function openSheet(title, body, onSubmit, { save = 'Save', remove = '', danger = false } = {}) {
  el.innerHTML = `<form novalidate><div class="row"><h2 id="sheet-title">${title}</h2><button type="button" class="link" data-close>Cancel</button></div>${body}<p class="error" role="alert"></p>
    <button class="btn wide ${danger ? 'danger' : 'accent'}">${save}</button>${remove ? `<button type="button" class="btn danger wide" data-remove>${remove}</button>` : ''}</form>`;
  el.setAttribute('aria-labelledby', 'sheet-title');
  const form = $('form', el);
  form.onsubmit = (e) => { e.preventDefault(); const error = onSubmit(new FormData(form)); if (error) $('.error', form).textContent = error; else el.close(); };
  el.showModal();
  return form;
}
export const confirmSheet = (title, text, save, onYes) => openSheet(title, `<p>${text}</p>`, () => { onYes(); }, { save, danger: true });
const put = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);
const input = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><input name="${name}" autocomplete="off" value="${esc(value ?? '')}" ${attrs}></label>`;

export function expenseSheet({ store, today, currency, model, saved, undoable, show }, { id } = {}) {
  const { state } = store, old = state.expenses.find((e) => e.id === id);
  const counts = new Map();
  for (const e of state.expenses.slice(-60)) { const k = `${e.category}|${e.note}`; if (e.note && !e.recurring) counts.set(k, { e, n: (counts.get(k)?.n ?? 0) + 1 }); }
  const quick = old ? [] : [...counts.values()].filter((c) => c.n > 1).sort((a, b) => b.n - a.n).slice(0, 3).map((c) => c.e);
  let suggestion = null, touched = !!old;
  const form = openSheet(old ? 'Edit expense' : 'New expense', `${input('amount', `Amount (${currency})`, old ? editable(old.amount) : '', 'class="amount num" inputmode="decimal" placeholder="0" autofocus')}
    ${quick.length ? `<div class="chips" aria-label="Frequent expenses">${quick.map((e, i) => `<button type="button" class="btn" data-quick="${i}">${esc(e.note)}</button>`).join('')}</div>` : ''}
    ${input('note', 'Note', old?.note, 'maxlength="80" placeholder="Lunch, bus ticket"')}
    <fieldset><legend>Category</legend>${chips('category', Object.fromEntries(CATEGORIES.map((c) => [c, c])), old?.category ?? 'Food')}<p class="small hint" id="hint" aria-live="polite"></p></fieldset>
    ${input('day', 'Date', old?.day ?? today, `type="date" max="${today}"`)}
    <label class="check"><input type="checkbox" name="recurring" ${old?.recurring ? 'checked' : ''}><span>Repeats monthly<br><span class="muted small">For fixed bills. They are set aside from your daily allowance.</span></span></label>`, (data) => {
    const amount = parseAmount(data.get('amount')), day = data.get('day'), category = data.get('category');
    if (!amount) return 'Enter an amount, like 120 or 49.50.';
    if (!isDay(day) || day > today) return 'Choose today or an earlier date.';
    // Choosing something other than the suggestion is a correction, and teaches the model.
    const corrected = old ? old.corrected || category !== old.category : suggestion !== null && category !== suggestion;
    saved(monthOf(day));
    const note = data.get('note').trim(), record = { id: old?.id ?? newId(), amount, category, note, day, createdDay: old?.createdDay ?? today, corrected, recurring: data.get('recurring') === 'on' };
    undoable((s) => { const { [day]: _, ...noSpend } = s.noSpend; return { ...s, noSpend, expenses: put(s.expenses, record) }; }, `${old ? 'Expense changed' : 'Expense added'}: ${note || category}, ${show(amount)}`);
  }, { remove: old && 'Delete expense' });
  const suggest = () => {
    if (touched) return;
    const s = suggestCategory(model, form.elements.note.value);
    suggestion = s?.category ?? null;
    if (s) form.elements.category.value = s.category;
    $('#hint', form).innerHTML = s ? `${badge(s.status)} ${s.status === 'average' ? 'Your most common category.' : s.sure ? `Suggested ${s.category}. Tap another to correct it.` : 'Not sure about this one, so it is set to Other.'}`
      : model.status === 'insufficient' && form.elements.note.value ? `${badge('insufficient')} Suggestions start after ${model.need} expenses with notes. You have ${model.have}.` : '';
  };
  form.elements.note.oninput = suggest;
  form.addEventListener('change', (e) => { if (e.target.name === 'category') { touched = true; $('#hint', form).textContent = ''; } });
  form.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-quick]');
    if (pick) { const q = quick[pick.dataset.quick]; form.elements.note.value = q.note; form.elements.category.value = q.category; if (!form.elements.amount.value) form.elements.amount.value = editable(q.amount); touched = true; suggestion = null; $('#hint', form).textContent = ''; form.elements.amount.focus(); }
    if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== id) }), `Expense deleted: ${old.note || old.category}`); }
  });
}

export function budgetSheet({ store, currency, undoable }) {
  openSheet('Monthly budget', `${input('amount', `Amount (${currency})`, editable(store.state.settings.budget), 'class="amount num" inputmode="decimal" autofocus')}<p class="muted">Include your fixed bills. Leave it empty for no budget.</p>`, (data) => {
    const text = data.get('amount').trim(), budget = text ? parseAmount(text) : 0;
    if (budget === null) return 'Enter an amount, like 10000.';
    undoable((s) => ({ ...s, settings: { ...s.settings, budget } }), 'Budget changed');
  });
}

export function questSheet({ store, today, undoable }, { id } = {}) {
  const old = store.state.quests.find((q) => q.id === id), type = old?.type ?? 'habit', days = old ? daysOn(old, today) : [1, 2, 3, 4, 5, 6, 7];
  const form = openSheet(old ? 'Edit quest' : 'New quest', `${input('name', 'What will you do?', old?.name, 'maxlength="60"')}
    ${old ? '' : `<fieldset><legend>Type</legend>${chips('type', { habit: 'Habit', reading: 'Reading', meditation: 'Meditation', workout: 'Workout' }, type)}</fieldset>`}
    <div data-target>${input('target', type === 'count' ? `Daily goal (${old.unit})` : 'Minutes', old?.target ?? 10, 'inputmode="numeric"')}</div>
    <fieldset><legend>Days</legend><div class="chips days">${WEEKDAYS.map((d, i) => `<label><input type="checkbox" name="days" value="${i + 1}" ${days.includes(i + 1) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
    ${input('reminder', 'Reminder time (optional)', old?.reminder, 'type="time"')}`, (data) => {
    const kind = old?.type ?? data.get('type'), name = data.get('name').trim(), chosen = data.getAll('days').map(Number), target = Number(data.get('target')), time = data.get('reminder');
    const needsTarget = isTimed({ type: kind }) || kind === 'count';
    if (!name) return 'Give the quest a name.';
    if (!chosen.length) return 'Choose at least one day.';
    if (needsTarget && !(Number.isInteger(target) && target >= 1 && target <= 180)) return 'Enter a whole number from 1 to 180.';
    const base = old ?? { id: newId(), type: kind, unit: '', archived: false, schedule: [{ from: today, days: chosen }] };
    const next = { ...base, name, target: needsTarget ? target : base.target ?? 10, reminder: isTime(time) ? time : null };
    undoable((s) => ({ ...s, quests: put(s.quests, old && chosen.join() !== days.join() ? reschedule(next, chosen, today) : next) }), `${old ? 'Quest changed' : 'Quest added'}: ${name}`);
  }, { remove: old && 'Archive quest' });
  const sync = () => { const t = form.elements.type?.value ?? type; $('[data-target]', form).hidden = !(isTimed({ type: t }) || t === 'count'); };
  sync();
  form.addEventListener('change', sync);
  form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => ({ ...s, timer: s.timer?.questId === id ? null : s.timer, quests: s.quests.map((q) => (q.id === id ? { ...reschedule(q, [], today), archived: true } : q)) }), `Quest archived: ${old.name}`); } });
}

export function profileSheet({ store, undoable }) {
  const p = store.state.profile ?? cleanProfile({});
  const form = openSheet('Your details', `<fieldset><legend>Goal</legend>${chips('goal', OPTIONS.goal, p.goal)}</fieldset><fieldset><legend>Experience</legend>${chips('experience', OPTIONS.experience, p.experience)}</fieldset>
    <fieldset><legend>Where do you train?</legend>${chips('place', OPTIONS.place, p.place)}</fieldset><fieldset data-home><legend>What do you have?</legend>${chips('equipment', OPTIONS.equipment, p.equipment, 'checkbox')}</fieldset>
    <fieldset><legend>Any injuries or painful areas?</legend>${chips('injuries', OPTIONS.injuries, p.injuries, 'checkbox')}</fieldset>
    <fieldset><legend>Workout days a week</legend>${chips('daysPerWeek', { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, String(p.daysPerWeek))}</fieldset>
    <div class="three">${input('age', 'Age', p.age, 'inputmode="numeric"')}${input('height', 'Height (cm)', p.height, 'inputmode="decimal"')}${input('weight', 'Weight (kg)', p.weight, 'inputmode="decimal"')}</div><p class="muted small">Age, height and weight are optional and stay on this device.</p>`, (data) => {
    const raw = Object.fromEntries(['goal', 'experience', 'place'].map((k) => [k, data.get(k)]));
    for (const k of ['age', 'height', 'weight']) {
      const text = data.get(k).trim(), n = Number(text);
      if (text && !(n >= LIMITS[k][0] && n <= LIMITS[k][1])) return `Enter ${k === 'age' ? 'an age' : `a ${k}`} from ${LIMITS[k][0]} to ${LIMITS[k][1]}, or leave it empty.`;
      raw[k] = text ? n : null;
    }
    const profile = cleanProfile({ ...raw, daysPerWeek: Number(data.get('daysPerWeek')), injuries: data.getAll('injuries'), equipment: data.getAll('equipment') });
    undoable((s) => ({ ...s, profile }), 'Details changed');
  });
  const sync = () => { $('[data-home]', form).hidden = form.elements.place.value === 'gym'; };
  sync();
  form.addEventListener('change', sync);
}

export const NUTRITION = { water: { name: 'Drink water', type: 'count', target: 6, unit: 'glasses' }, protein: { name: 'Protein with meals', type: 'count', target: 3, unit: 'meals' }, wholefood: { name: 'Eat a mostly whole-food meal', type: 'habit', target: 10, unit: '' } };
export function nutritionSheet({ store, today, undoable }) {
  const find = (id) => store.state.quests.find((q) => q.id === id), on = (id) => !!find(id) && !find(id).archived;
  openSheet('Nutrition habits', `${Object.entries(NUTRITION).map(([id, n]) => `<div class="row"><label class="check"><input type="checkbox" name="${id}" ${on(id) ? 'checked' : ''}><span>${n.name}</span></label>${n.type === 'count' ? `<label class="field short"><span>${n.unit}</span><input name="${id}-n" inputmode="numeric" autocomplete="off" value="${find(id)?.target ?? n.target}"></label>` : ''}</div>`).join('')}
    <p class="muted small">Needs differ with size, heat and activity, so treat these as starting points. This isn't medical or nutrition advice.</p>`, (data) => {
    let quests = store.state.quests;
    for (const [id, n] of Object.entries(NUTRITION)) {
      const wanted = data.get(id) === 'on', old = find(id), target = n.type === 'count' ? Number(data.get(`${id}-n`)) : 10;
      if (wanted && !(Number.isInteger(target) && target >= 1 && target <= 20)) return 'Enter a daily goal from 1 to 20.';
      if (wanted && !old) quests = [...quests, { id, ...n, target, archived: false, reminder: null, schedule: [{ from: today, days: [1, 2, 3, 4, 5, 6, 7] }] }];
      else if (old && wanted) quests = put(quests, { ...(old.archived ? reschedule(old, [1, 2, 3, 4, 5, 6, 7], today) : old), archived: false, target });
      else if (old && !old.archived) quests = put(quests, { ...reschedule(old, [], today), archived: true });
    }
    undoable((s) => ({ ...s, quests }), 'Nutrition habits changed');
  });
}
