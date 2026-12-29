import { GROUPS, LIFE, MOST_PER_KIND, lifeOf, lifeText, putLife, reasonToShow } from '../domain/life.js';
import { PALETTES, PERSON, SOUNDS, newId } from '../storage/schema.js';
import { $, button, chips, esc, looks } from './common.js';
import { confirmSheet, goalSheet, openSheet, questSheet } from './sheets.js';

const one = (state, kind) => { const text = lifeText(state, kind); return `<div class="block stack tight"><div class="row"><h3>${LIFE[kind].name}</h3>${button(text ? 'Edit' : 'Add', 'life', { data: { kind }, key: `life-${kind}`, attrs: `aria-label="${text ? 'Edit' : 'Add'}: ${LIFE[kind].name}"` })}</div>${text ? `<p class="prose">${esc(text)}</p>` : ''}</div>`; };
function many(state, kind) {
  const items = lifeOf(state, kind), k = LIFE[kind];
  return `<div class="block stack tight"><div class="row"><h3>${k.name}</h3>${items.length < MOST_PER_KIND ? button('Add', 'life', { data: { kind }, key: `life-${kind}`, attrs: `aria-label="Add: ${k.name}"` }) : ''}</div>${items.length ? `<ul class="plain">${items.map((x) => `<li class="row wrap"><span class="grow">${esc(x.text)}</span><span class="counter">${k.goal ? button('Make it a goal', 'lifeGoal', { data: { id: x.id }, cls: 'link small' }) : k.quest ? button('Make it a quest', 'lifeQuest', { data: { id: x.id }, cls: 'link small' }) : ''}${button('Edit', 'life', { data: { kind, id: x.id }, cls: 'link small', attrs: `aria-label="Edit: ${esc(x.text)}"` })}</span></li>`).join('')}</ul>` : ''}</div>`;
}
const group = (state, id) => `<section class="card stack life" id="life-${id}"><div><h2>${GROUPS[id][0]}</h2><p class="muted small">${GROUPS[id][1]}</p></div>${Object.keys(LIFE).filter((k) => LIFE[k].group === id).map((k) => (LIFE[k].one ? one(state, k) : many(state, k))).join('')}</section>`;

export function lifeScreen({ state, reason }) {
  const { person, settings } = state;
  return `<header class="full row"><h1>My Life</h1></header>
  <p class="full">A quiet place for what matters to you. Everything here is optional, and you can change or delete it at any time.</p>
  <div class="stack column"><section class="card stack" id="life-basics"><div class="row"><h2>The basics</h2>${button('Edit', 'person')}</div><dl><dt>Name</dt><dd>${esc(person.name || 'Not given')}</dd><dt>Focus</dt><dd>${person.focus ? PERSON.focus[person.focus] : 'Not chosen'}</dd><dt>Time for myself</dt><dd>${PERSON.minutes[person.minutes]} a day</dd><dt>Tone</dt><dd>${PERSON.style[person.style]}</dd></dl></section>
    ${group(state, 'me')}${group(state, 'ahead')}</div>
  <div class="stack column"><section class="card stack" id="reasons"><h2>One of my reasons</h2>${lifeOf(state, 'reason').length ? `${reason ? `<p class="quote" role="status">${esc(reason.text)}</p>` : '<p class="muted">Your own words, when you want them.</p>'}<div>${button(reason ? 'Another one' : 'Show me one', 'lifeReason')}</div>` : '<p class="muted">Write down why you want to keep going. You can ask for one here or in RESET on a hard day.</p>'}</section>
    ${group(state, 'good')}
    <section class="card stack" id="life-prefs"><h2>How I like it</h2><fieldset data-setting="meditation"><legend>Usual meditation time</legend>${chips('meditation', Object.fromEntries([1, 3, 5, 10, 15, 20, 30].map((n) => [n, `${n} min`])), String(settings.meditation))}</fieldset>
      <fieldset data-setting="sound"><legend>Favourite sound</legend>${chips('sound', { none: 'None', ...SOUNDS }, settings.sound ?? 'none')}</fieldset><p class="muted small">Choosing one doesn't play it. Reminder times belong to each quest.</p>${looks(PALETTES, settings.palette)}</section>
    <section class="card stack" id="life-privacy"><h2>Who can see this</h2><p>Nobody but you, on this device. SWARTHH has no server, and nothing here goes to an AI, an advert or the learning models. Notifications never show it.</p><p class="muted small">It isn't locked with a password, so anyone who can open this browser can read it. It is part of your backup files. Older safety copies and backups keep what you delete here.</p>
      ${state.life.length ? `<div>${button('Delete everything in My Life', 'lifeClear', { cls: 'danger' })}</div>` : ''}</section></div>`;
}

export function lifeActions({ store, undoable, render, sheetContext }) {
  let reason = null;
  const find = (id) => store.state.life.find((x) => x.id === id);
  return {
    get reason() { return reason && find(reason.id) ? find(reason.id) : null; },
    actions: {
      life({ kind, id }) {
        const k = LIFE[kind], old = find(k.one ? kind : id), field = k.max > 100 ? `<textarea name="text" rows="4" maxlength="${k.max}">${esc(old?.text ?? '')}</textarea>` : `<input name="text" maxlength="${k.max}" autocomplete="off" value="${esc(old?.text ?? '')}">`;
        const form = openSheet(k.name, `<label class="field"><span>In your own words</span>${field}</label>`, (data) => {
          const text = data.get('text').trim();
          if (!text) return 'Write a few words, or tap Cancel.';
          undoable((s) => putLife(s, { id: old?.id ?? newId(), kind, text }), old ? 'Changed' : 'Added to My Life');
        }, { remove: old && 'Delete' });
        form.addEventListener('click', (e) => { if (e.target.closest('[data-remove]')) { $('#sheet').close(); undoable((s) => putLife(s, { id: old.id, kind, text: '' }), 'Deleted from My Life'); } });
      },
      lifeReason() { reason = reasonToShow(store.state, reason?.id); render(); },
      lifeGoal({ id }) { goalSheet(sheetContext(), { name: find(id).text }); },
      lifeQuest({ id }) { questSheet(sheetContext(), { name: find(id).text }); },
      lifeClear() { confirmSheet('Delete everything in My Life?', 'Your name, goals and quests stay. Backup files and safety copies made earlier still contain what you wrote.', 'Delete it all', () => undoable((s) => ({ ...s, life: [] }), 'My Life is empty')); },
    },
  };
}
