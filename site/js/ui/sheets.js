import { CATEGORIES, editable, readAmount } from '../domain/budgetEngine.js';
import { billFrom, stopBill, unlink } from '../domain/bills.js';
import { WEEKDAYS, isDay, monthOf } from '../domain/dates.js';
import { suggestCategory } from '../domain/mlModels.js';
import { archive, daysOn, isTimed, reschedule, restore } from '../domain/quests.js';
import { shown, stored, unitName } from '../domain/units.js';
import { STAGE_IDEAS } from '../domain/goals.js';
import { LIMITS, OPTIONS, PERSON, cleanPerson, cleanProfile, isTime, newId } from '../storage/schema.js';
import { $, badge, chips, esc, freeToast } from './common.js';
import { receiptBox, receiptPart } from './receiptBox.js';

const el = $('#sheet');
el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) el.close(); });
/** onSubmit returns an error to show, or nothing to close the sheet. When it has to wait, the button is off until it is done. */
export function openSheet(title, body, onSubmit, { save = 'Save', remove = '', danger = false } = {}) {
  freeToast(el);
  el.innerHTML = `<form novalidate><div class="row"><h2 id="sheet-title">${esc(title)}</h2><button type="button" class="link" data-close>Cancel</button></div>${body}<p class="error" role="alert"></p>
    <button class="btn wide ${danger ? 'danger' : 'accent'}">${save}</button>${remove ? `<button type="button" class="btn danger wide" data-remove>${remove}</button>` : ''}</form>`;
  el.setAttribute('aria-labelledby', 'sheet-title');
  const form = $('form', el);
  const finish = (error) => { if (!form.isConnected) return; if (error) $('.error', form).textContent = error; else el.close(); }, go = $('.btn.wide', form);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const result = onSubmit(new FormData(form));
    if (!result?.then) return finish(result);
    go.disabled = true;
    result.then(finish, () => finish("That didn't work, and nothing was saved. Please try again.")).finally(() => { go.disabled = false; });
  };
  el.showModal();
  return form;
}
export const confirmSheet = (title, text, save, onYes, { danger = true } = {}) => openSheet(title, `<p>${text}</p>`, () => { onYes(); }, { save, danger });
const put = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);
const input = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><input name="${name}" autocomplete="off" value="${esc(value ?? '')}" ${attrs}></label>`;

/** A box for money that always shows how the amount was understood before anything is saved. */
const amountInput = (label, value) => `<div class="stack tight">${input('amount', label, value, 'class="amount num" inputmode="decimal" placeholder="0" autofocus')}<p class="small" data-reading aria-live="polite"></p></div>`;
function watchAmount(form, locale, show) {
  const update = () => { const { minor, unclear } = readAmount(form.elements.amount.value, locale), at = $('[data-reading]', form); at.className = unclear ? 'small over' : 'small muted'; at.textContent = minor ? `Will be saved as ${show(minor)}` : unclear ? "Not clear yet. Type it without a thousands separator." : ''; };
  form.elements.amount.addEventListener('input', update); update();
  return update;
}
const amountError = ({ unclear }, text) => (unclear ? `“${text}” could mean two amounts. Type it like 1250 or 1250.50.` : 'Enter an amount, like 120 or 49.50.');

export function expenseSheet({ store, today, currency, model, saved, undoable, show, locale, receipts }, { id, day: startDay } = {}) {
  const { state } = store, old = state.expenses.find((e) => e.id === id);
  const bill = old?.billId ? state.bills.find((b) => b.id === old.billId) : null, counts = new Map();
  for (const e of state.expenses.slice(-60)) { const k = `${e.category}|${e.note}`; if (e.note && !e.billId) counts.set(k, { e, n: (counts.get(k)?.n ?? 0) + 1 }); }
  const quick = old ? [] : [...counts.values()].filter((c) => c.n > 1).sort((a, b) => b.n - a.n).slice(0, 3).map((c) => c.e);
  let suggestion = null, touched = !!old;
  const form = openSheet(old ? 'Edit expense' : 'New expense', `${amountInput(`Amount (${currency})`, old ? editable(old.amount) : '')}
    ${quick.length ? `<div class="chips" aria-label="Frequent expenses">${quick.map((e, i) => `<button type="button" class="btn" data-quick="${i}">${esc(e.note)}</button>`).join('')}</div>` : ''}
    ${input('note', 'Note', old?.note, 'maxlength="80" placeholder="Lunch, bus ticket"')}
    <fieldset><legend>Category</legend>${chips('category', Object.fromEntries(CATEGORIES.map((c) => [c, c])), old?.category ?? 'Food')}<p class="small hint" id="hint" aria-live="polite"></p></fieldset>
    ${input('day', 'Date', old?.day ?? startDay ?? today, `type="date" max="${today}"`)}
    <label class="check"><input type="checkbox" name="monthly" ${old?.billId ? 'checked' : ''}><span>${bill ? `Payment for ${esc(bill.name)}` : 'Monthly bill'}<br><span class="muted small">${bill ? 'Changing this payment leaves the bill as it is. Edit the bill on the Money screen.' : 'It comes back every month and is set aside from your daily allowance.'}</span></span></label>
    ${receiptPart(old)}`, (data) => {
    const read = readAmount(data.get('amount'), locale), amount = read.minor, day = data.get('day'), category = data.get('category');
    if (!amount) return amountError(read, data.get('amount'));
    if (!isDay(day) || day > today) return 'Choose today or an earlier date.';
    const doubt = receipt.check({ amount, day });
    if (doubt) return doubt;
    // Choosing something other than the suggestion is a correction, and teaches the model.
    const corrected = old ? old.corrected || category !== old.category : suggestion !== null && category !== suggestion;
    const note = data.get('note').trim(), details = data.get('details').trim(), record = { id: old?.id ?? newId(), amount, category, note, day, createdDay: old?.createdDay ?? today, corrected, billId: old?.billId ?? null, ...(receipt.id ? { receipt: receipt.id } : {}), ...(details ? { details } : {}) }, monthly = data.get('monthly') === 'on', verdict = store.state.budgetDays[day], final = verdict && !verdict.noBudget;
    const save = () => { saved(monthOf(day)); undoable((s) => { const { [day]: _, ...noSpend } = s.noSpend;
      let next = { ...s, noSpend, expenses: put(s.expenses, record) };
      if (monthly && !record.billId) { const made = billFrom(newId(), record); next = { ...next, bills: [...next.bills, made], expenses: put(next.expenses, { ...record, billId: made.id }) }; }
      return monthly ? next : unlink(next, record.id);
    }, `${old ? 'Expense changed' : 'Expense added'}: ${note || category}, ${show(amount)}`, final ? "That day's budget result was already final, so its XP stays the same." : ''); };
    // The picture first: an expense never points to a picture that couldn't be stored.
    const waiting = receipt.keep();
    return waiting ? waiting.then(() => { save(); }, (error) => error.message) : save();
  }, { remove: old && 'Delete expense' });
  const suggest = () => {
    if (touched) return;
    const s = suggestCategory(model, form.elements.note.value);
    suggestion = s?.category ?? null;
    if (s) form.elements.category.value = s.category;
    $('#hint', form).innerHTML = s ? `${badge(s.status)} ${s.status === 'average' ? 'Your most common category.' : s.sure ? `Suggested ${s.category}. Tap another to correct it.` : 'Not sure about this one, so it is set to Other.'}`
      : model.status === 'insufficient' && form.elements.note.value ? `${badge('insufficient')} Suggestions start after ${model.need} expenses with notes. You have ${model.have}.` : '';
  };
  const receipt = receiptBox(form, { receipts, state: () => store.state, old, today, locale, show, monthFirst: state.settings.dates === 'month', onText: () => suggest() });
  const reading = watchAmount(form, locale, show);
  form.elements.note.oninput = suggest;
  form.addEventListener('change', (e) => { if (e.target.name === 'category') { touched = true; $('#hint', form).textContent = ''; } });
  form.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-quick]');
    if (pick) { const q = quick[pick.dataset.quick]; form.elements.note.value = q.note; form.elements.category.value = q.category; if (!form.elements.amount.value) form.elements.amount.value = editable(q.amount); reading(); touched = true; suggestion = null; $('#hint', form).textContent = ''; form.elements.amount.focus(); }
    if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => { const free = unlink(s, id); return { ...free, expenses: free.expenses.filter((x) => x.id !== id) }; }, `Expense deleted: ${old.note || old.category}`); }
  });
}

export function billSheet({ store, today, currency, undoable, show, locale }, { id }) {
  const old = store.state.bills.find((b) => b.id === id), month = monthOf(today);
  if (!old) return;
  const form = openSheet('Edit bill', `${amountInput(`Usual amount (${currency})`, editable(old.amount))}
    ${input('name', 'Name', old.name, 'maxlength="80"')}
    <fieldset><legend>Category</legend>${chips('category', Object.fromEntries(CATEGORIES.map((c) => [c, c])), old.category)}</fieldset>
    ${input('due', 'Day of the month', old.day, 'inputmode="numeric"')}
    <label class="check"><input type="checkbox" name="skip" ${old.skipped.includes(month) ? 'checked' : ''}><span>Skip this month<br><span class="muted small">Nothing is set aside now, and the bill returns next month.</span></span></label>
    <p class="muted small">Payments you already logged stay as they are.</p>`, (data) => {
    const read = readAmount(data.get('amount'), locale), name = data.get('name').trim(), day = Number(data.get('due'));
    if (!read.minor) return amountError(read, data.get('amount'));
    if (!name) return 'Give the bill a name.';
    if (!(Number.isInteger(day) && day >= 1 && day <= 31)) return 'Enter a day from 1 to 31.';
    const skipped = [...old.skipped.filter((m) => m !== month), ...(data.get('skip') === 'on' ? [month] : [])];
    undoable((s) => ({ ...s, bills: put(s.bills, { ...old, amount: read.minor, name, category: data.get('category'), day, skipped }) }), `Bill changed: ${name}`);
  }, { remove: 'Stop this bill' });
  watchAmount(form, locale, show);
  form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => stopBill(s, id, month), `Bill stopped: ${old.name}`); } });
}

export function budgetSheet({ store, currency, undoable, show, locale }) {
  const form = openSheet('Monthly budget', `${amountInput(`Amount (${currency})`, editable(store.state.settings.budget))}<p class="muted">Include your fixed bills. Leave it empty for no budget.</p>`, (data) => {
    const text = data.get('amount').trim(), read = text ? readAmount(text, locale) : { minor: 0 }, budget = read.minor;
    if (budget === null) return amountError(read, text);
    undoable((s) => ({ ...s, settings: { ...s.settings, budget } }), 'Budget changed');
  });
  watchAmount(form, locale, show);
}

export function questSheet({ store, today, undoable }, { id, name: wish = '' } = {}) {
  const old = store.state.quests.find((q) => q.id === id), type = old?.type ?? 'habit', days = old ? daysOn(old, today) : [1, 2, 3, 4, 5, 6, 7];
  const form = openSheet(old ? 'Edit quest' : 'New quest', `${input('name', 'What will you do?', old?.name ?? wish, 'maxlength="60"')}
    ${old ? '' : `<fieldset><legend>Type</legend>${chips('type', { habit: 'Habit', reading: 'Reading', meditation: 'Meditation', workout: 'Workout' }, type)}</fieldset>`}
    <div data-target>${input('target', type === 'count' ? `Daily goal (${esc(old.unit)})` : 'Minutes', old?.target ?? 10, 'inputmode="numeric"')}</div>
    <fieldset><legend>Days</legend><div class="chips days">${WEEKDAYS.map((d, i) => `<label><input type="checkbox" name="days" value="${i + 1}" ${days.includes(i + 1) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
    ${input('reminder', 'Reminder time (optional)', old?.reminder, 'type="time"')}`, (data) => {
    const kind = old?.type ?? data.get('type'), name = data.get('name').trim(), chosen = data.getAll('days').map(Number), target = Number(data.get('target')), time = data.get('reminder');
    const needsTarget = isTimed({ type: kind }) || kind === 'count';
    if (!name) return 'Give the quest a name.';
    if (!chosen.length) return 'Choose at least one day.';
    if (needsTarget && !(Number.isInteger(target) && target >= 1 && target <= 180)) return 'Enter a whole number from 1 to 180.';
    const base = old ?? { id: newId(), type: kind, unit: '', archived: false, resumeDays: null, schedule: [{ from: today, days: chosen }] };
    const next = { ...base, name, target: needsTarget ? target : base.target ?? 10, reminder: isTime(time) ? time : null };
    undoable((s) => ({ ...s, quests: put(s.quests, old && chosen.join() !== days.join() ? reschedule(next, chosen, today) : next) }), `${old ? 'Quest changed' : 'Quest added'}: ${name}`);
  }, { remove: old && 'Archive quest' });
  const sync = () => { const t = form.elements.type?.value ?? type; $('[data-target]', form).hidden = !(isTimed({ type: t }) || t === 'count'); };
  sync();
  form.addEventListener('change', sync);
  form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => ({ ...s, timer: s.timer?.questId === id ? null : s.timer, quests: s.quests.map((q) => (q.id === id ? archive(q, today) : q)) }), `Quest archived: ${old.name}`); } });
}

export function profileSheet({ store, undoable }) {
  const p = store.state.profile ?? cleanProfile({}), { units } = store.state.settings, before = { age: p.age, height: shown('height', p.height, units), weight: shown('weight', p.weight, units) };
  const form = openSheet('Your details', `<fieldset><legend>Goal</legend>${chips('goal', OPTIONS.goal, p.goal)}</fieldset><fieldset><legend>Experience</legend>${chips('experience', OPTIONS.experience, p.experience)}</fieldset>
    <fieldset><legend>Where do you train?</legend>${chips('place', OPTIONS.place, p.place)}</fieldset><fieldset data-home><legend>What do you have?</legend>${chips('equipment', OPTIONS.equipment, p.equipment, 'checkbox')}</fieldset>
    <fieldset><legend>Time for each workout</legend>${chips('sessionMinutes', OPTIONS.sessionMinutes, String(p.sessionMinutes))}</fieldset><fieldset><legend>Any injuries or painful areas?</legend>${chips('injuries', OPTIONS.injuries, p.injuries, 'checkbox')}<label class="check"><input type="checkbox" name="caution" value="1" ${p.caution ? 'checked' : ''}><span>A doctor told me to be careful with exercise, or I get chest pain or dizziness when I move</span></label></fieldset>
    <fieldset><legend>Workout days a week</legend>${chips('daysPerWeek', { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, String(p.daysPerWeek))}</fieldset>
    <div class="three">${input('age', 'Age', p.age, 'inputmode="numeric"')}${input('height', `Height (${unitName('height', units)})`, before.height, 'inputmode="decimal"')}${input('weight', `Weight (${unitName('weight', units)})`, before.weight, 'inputmode="decimal"')}</div><p class="muted small">Age, height and weight are optional and stay on this device.</p>`, (data) => {
    const raw = Object.fromEntries(['goal', 'experience', 'place'].map((k) => [k, data.get(k)]));
    for (const k of ['age', 'height', 'weight']) {
      const text = data.get(k).trim(), typed = Number(text.replace(',', '.')), seen = (v) => (k === 'age' ? v : Math.round(shown(k, v, units)));
      // A number that was not touched keeps its exact stored value.
      const n = k === 'age' ? typed : typed === before[k] ? p[k] : stored(k, typed, units);
      if (text && !(n >= LIMITS[k][0] && n <= LIMITS[k][1])) return `Enter ${k === 'age' ? 'an age' : `a ${k}`} from ${seen(LIMITS[k][0])} to ${seen(LIMITS[k][1])}, or leave it empty.`;
      raw[k] = text ? n : null;
    }
    const profile = cleanProfile({ history: p.history, sessionMinutes: data.get('sessionMinutes'), caution: data.get('caution') === '1', ...raw, daysPerWeek: Number(data.get('daysPerWeek')), injuries: data.getAll('injuries'), equipment: data.getAll('equipment') });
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
      if (wanted && !old) quests = [...quests, { id, ...n, target, archived: false, resumeDays: null, reminder: null, schedule: [{ from: today, days: [1, 2, 3, 4, 5, 6, 7] }] }];
      else if (old && wanted) quests = put(quests, { ...(old.archived ? restore(old, today) : old), target });
      else if (old && !old.archived) quests = put(quests, archive(old, today));
    }
    undoable((s) => ({ ...s, quests }), 'Nutrition habits changed');
  });
}

/** Four questions at most. Everything else is asked where it is needed. */
export function personSheet({ store, undoable }) {
  const p = store.state.person;
  openSheet(p.asked ? 'Your focus and time' : 'Welcome to SWARTHH', `${input('name', 'What should we call you? (optional)', p.name, 'maxlength="40"')}
    <fieldset><legend>What do you want to build first?</legend>${chips('focus', PERSON.focus, p.focus)}</fieldset>
    <fieldset><legend>Realistic time for yourself each day</legend>${chips('minutes', PERSON.minutes, String(p.minutes))}</fieldset>
    <fieldset><legend>How should SWARTHH talk to you?</legend>${chips('style', PERSON.style, p.style)}</fieldset>
    <p class="muted small">Your focus and time decide what MIND suggests first. It stays on this device, and you can change it at any time.</p>`, (data) => {
    const person = cleanPerson({ barrier: p.barrier, name: data.get('name'), focus: data.get('focus'), minutes: data.get('minutes'), style: data.get('style'), asked: true });
    undoable((s) => ({ ...s, person }), 'Focus and time saved');
  });
}
const lines = (text) => text.split('\n').map((x) => x.trim().slice(0, 100)).filter(Boolean);
export function goalSheet({ store, today, undoable }, { id, name: wish = '' } = {}) {
  const old = store.state.goals.find((g) => g.id === id), focus = old?.focus ?? store.state.person.focus ?? 'mind';
  let typed = !!old;
  const form = openSheet(old ? 'Edit goal' : 'New goal', `${input('name', 'What do you want to reach?', old?.name ?? wish, 'maxlength="80" placeholder="Pass the DBMS exam"')}
    <fieldset><legend>Part of life</legend>${chips('focus', PERSON.focus, focus)}</fieldset>
    ${input('due', 'By when? (optional)', old?.due, `type="date" min="${old?.start ?? today}"`)}
    ${input('minutes', 'Minutes at a time', old?.minutes ?? 20, 'inputmode="numeric"')}
    <label class="field"><span>Stages, one per line</span><textarea name="stages" rows="5">${esc((old?.stages.map((s) => s.name) ?? STAGE_IDEAS[focus]).join('\n'))}</textarea></label><p class="muted small">${old ? 'Stages that keep their exact words stay ticked.' : 'These are only a starting point. Rewrite them in your own words.'}</p>`, (data) => {
    const name = data.get('name').trim(), due = data.get('due') || null, minutes = Number(data.get('minutes')), stages = lines(data.get('stages')).slice(0, 20);
    if (!name) return 'Give the goal a name.';
    if (due && (!isDay(due) || due < (old?.start ?? today))) return 'Choose a date from today on, or leave it empty.';
    if (!(Number.isInteger(minutes) && minutes >= 5 && minutes <= 180)) return 'Enter 5 to 180 minutes.';
    if (!stages.length) return 'Add at least one stage.';
    const left = [...(old?.stages ?? [])], keep = (text) => { const i = left.findIndex((s) => s.name === text); return i < 0 ? { id: newId(), name: text, done: null } : left.splice(i, 1)[0]; };
    const goal = { id: old?.id ?? newId(), name, focus: data.get('focus'), start: old?.start ?? today, due, minutes, stages: stages.map(keep), closed: old?.closed ?? null };
    undoable((s) => ({ ...s, goals: put(s.goals, goal) }), `${old ? 'Goal changed' : 'Goal added'}: ${name}`);
  }, { remove: old && 'Delete goal' });
  form.elements.stages.addEventListener('input', () => { typed = true; });
  form.addEventListener('change', (e) => { if (e.target.name === 'focus' && !typed) form.elements.stages.value = STAGE_IDEAS[e.target.value].join('\n'); });
  form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { el.close(); undoable((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) }), `Goal deleted: ${old.name}`); } });
}
export function timeSheet({ store }, { id }) {
  const form = openSheet('A better time', `${input('time', 'When suits you?', store.state.mind.times[id] ?? '', 'type="time"')}<p class="muted small">MIND uses this from now on. Leave it empty to forget it.</p>`, (data) => {
    const time = data.get('time');
    store.update((s) => { const { [id]: _, ...times } = s.mind.times; return { ...s, mind: { ...s.mind, times: isTime(time) ? { ...times, [id]: time } : times } }; });
  });
  return form;
}
export function reflectSheet({ store, today }) {
  const n = store.state.mind.notes[today] ?? { good: '', hard: '', next: '' };
  openSheet('Look back on today', `${input('good', 'What went well?', n.good, 'maxlength="300"')}${input('hard', 'What got in the way?', n.hard, 'maxlength="300"')}${input('next', 'One small first step for tomorrow', n.next, 'maxlength="120"')}<p class="muted small">All optional. It is saved on this device only, and tomorrow's Today screen shows your first step.</p>`, (data) => {
    const note = Object.fromEntries(['good', 'hard', 'next'].map((k) => [k, data.get(k).trim()]));
    if (!note.good && !note.hard && !note.next) return 'Write something, or tap Cancel.';
    store.update((s) => ({ ...s, mind: { ...s.mind, notes: { ...s.mind.notes, [today]: note } } }));
  });
}
export function messageSheet({ store }) {
  openSheet('A comforting message', input('text', 'Something kind to read on a hard day', '', 'maxlength="200" placeholder="This will pass, like the last time."'), (data) => {
    const text = data.get('text').trim();
    if (!text) return 'Write a few words.';
    store.update((s) => ({ ...s, reset: { ...s.reset, messages: [...s.reset.messages, { id: newId(), text }].slice(-30) } }));
  });
}
