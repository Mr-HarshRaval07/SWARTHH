import { lessonOfDay, searchLessons, toggleFave, toggleRead } from '../domain/dailyCode.js';
import { $, ICON, button, chips, esc, plural } from './common.js';

/** The lessons are loaded the first time they are needed. The service worker already keeps them for offline use. */
let book = null, wanted = null, failed = false;
const view = { text: '', show: 'pick', skip: 0 }, SHOW = { pick: 'For you', faves: 'Favourites', open: 'Not read yet', done: 'Read', all: 'All' };
const PATH = 'path-', DOOR = 'in-', ICONS = { indoor: 'home', outdoor: 'walk', people: 'people', self: 'profile' }, COLOUR = { indoor: 'mind', outdoor: 'wealth', people: 'surprise', self: 'calm' };
/** The suggestion on this page. "Another one" moves on, in memory only. */
const pickFor = (state, day) => { const first = lessonOfDay(book.LESSONS, state.code.done, day), open = book.LESSONS.filter((l) => !state.code.done[l.id] || l === first); return open[(open.indexOf(first) + view.skip) % open.length]; };
/** The full list shows only when someone searches or asks for it. */
const browsing = () => view.text.trim() !== '' || view.show !== 'pick';
export const lessonToday = (state, day) => (book && state.code.daily ? lessonOfDay(book.LESSONS, state.code.done, day) : null);
const chosen = () => location.hash.split('/')[1] || null;
const fact = (l) => `${esc(l.topic)} · ${l.minutes} min · ${esc(l.level)}`;

function row(l, { done, faves }) {
  const loved = faves.includes(l.id);
  return `<li class="item ${done[l.id] ? 'read' : ''}" style="--c:var(--${COLOUR[l.pillar]})"><a class="grow row start" href="#code/${l.id}"><span class="tick">${ICON.tick}</span><span><span class="name">${esc(l.title)}</span><br><span class="muted small">${fact(l)}${done[l.id] ? ' · Read' : ''}</span></span></a>
    <button type="button" class="icon heart" data-do="codeFave" data-id="${l.id}" data-k="f-${l.id}" aria-pressed="${loved}" aria-label="Favourite: ${esc(l.title)}">${ICON.heart}</button></li>`;
}
const matches = (html) => plural(html.split('<li class="item').length - 1, 'lesson');
function found(state) {
  const { code } = state, keep = { faves: (l) => code.faves.includes(l.id), done: (l) => !!code.done[l.id], open: (l) => !code.done[l.id] }[view.show] ?? (() => true);
  const list = searchLessons(book.LESSONS.filter(keep), view.text);
  if (!list.length) return `<p class="card muted">${view.show === 'faves' && !code.faves.length ? 'Tap the heart next to a lesson to keep it here.' : 'No lesson matches. Try another word.'}</p>`;
  return Object.entries(book.PILLARS).map(([id, [name, line]]) => [name, line, list.filter((l) => l.pillar === id)]).filter(([, , x]) => x.length)
    .map(([name, line, x]) => `<section class="stack tight"><div><h3>${name}</h3><p class="muted small">${line}</p></div><ul class="list">${x.map((l) => row(l, code)).join('')}</ul></section>`).join('');
}
const back = (to, text) => `<a class="link" href="${to}">${ICON.back} ${text}</a>`;

const readIn = (state, list) => list.filter((l) => state.code.done[l.id]).length;
function forYou(state, today) {
  const { LESSONS, COLLECTIONS, PILLARS } = book, l = pickFor(state, today), last = LESSONS.find((x) => x.id === state.code.last && !state.code.done[x.id] && x !== l);
  return `<section class="card pick stack" id="code-today" style="--c:var(--${COLOUR[l.pillar]})"><p class="eyebrow">${ICON.code} A small idea, if you like</p><h2 class="big-title">${esc(l.title)}</h2><p>${esc(l.say)}</p><p class="muted small">${fact(l)}</p><div class="row wrap start"><a class="btn accent" href="#code/${l.id}">Read it ${ICON.arrow}</a>${button('Another one', 'codeNext', { key: 'code-next' })}</div></section>
    ${last ? `<a class="card row" id="code-last" href="#code/${last.id}"><span class="grow"><span class="muted small">Continue reading</span><br><strong>${esc(last.title)}</strong></span>${ICON.next}</a>` : ''}
    <section class="stack"><h2>Where do you need it?</h2><ul class="doors">${Object.entries(PILLARS).map(([id, [name, line]]) => { const all = LESSONS.filter((x) => x.pillar === id), read = readIn(state, all); return `<li><a href="#code/${DOOR}${id}" style="--c:var(--${COLOUR[id]})">${ICON[ICONS[id]]}<strong>${name}</strong><span class="small">${line}</span><span class="meter tint" aria-hidden="true"><i style="width:${read / all.length * 100}%"></i></span><span class="muted small num">${read} of ${all.length} read</span></a></li>`; }).join('')}</ul></section>
    <section class="stack tight"><h2>Collections</h2><ul class="shelf" id="paths">${Object.entries(COLLECTIONS).map(([id, [name, line, ids]]) => `<li><a class="card" href="#code/${PATH}${id}"><strong>${esc(name)}</strong><span class="small">${esc(line)}</span><span class="muted small num">${ids.filter((x) => state.code.done[x]).length} of ${ids.length} read</span></a></li>`).join('')}</ul></section>
    <section class="card stack tight"><label class="check"><input type="checkbox" data-code="daily" data-k="code-daily" ${state.code.daily ? 'checked' : ''}><span>Also suggest one lesson a day on Today<br><span class="muted small">Off unless you want it. Lessons are never graded, and skipping them costs nothing.</span></span></label></section>`;
}
function overview({ state, today }) {
  const open = browsing(), list = open ? found(state) : '';
  return `<header class="full"><h1>The Daily Code</h1><p class="muted">${book.LESSONS.length} small lessons for everyday life, about two minutes each. Read what you need, when you need it.</p></header>
  <div class="full stack" id="lessons"><label class="field"><span class="sr">Search the lessons</span><input type="search" id="code-search" data-k="code-search" autocomplete="off" maxlength="60" placeholder="Search: queue, friends, anger…" value="${esc(view.text)}"></label>
    <div data-code="show" role="group" aria-label="Which lessons to show">${chips('code-show', SHOW, view.show)}</div><p class="muted small" role="status" id="code-count">${open ? matches(list) : ''}</p></div>
  <div class="full stack" id="code-list" ${open ? '' : 'hidden'}>${list}</div><div class="full stack column" id="code-home" ${open ? 'hidden' : ''}>${forYou(state, today)}</div>`;
}
function door(state, id) {
  const [name, line] = book.PILLARS[id], list = book.LESSONS.filter((l) => l.pillar === id);
  return `<header class="full">${back('#code', 'The Daily Code')}<h1>${name}</h1><p class="muted">${line}. ${readIn(state, list)} of ${list.length} read.</p></header><section class="full"><ul class="list">${list.map((l) => row(l, state.code)).join('')}</ul></section>`;
}
function path(state, id) {
  const [name, line, ids] = book.COLLECTIONS[id], list = ids.map((x) => book.LESSONS.find((l) => l.id === x));
  return `<header class="full">${back('#code', 'The Daily Code')}<h1>${esc(name)}</h1><p class="muted">${esc(line)} ${ids.filter((x) => state.code.done[x]).length} of ${ids.length} read.</p></header><section class="full"><ul class="list">${list.map((l) => row(l, state.code)).join('')}</ul></section>`;
}
function lesson(state, l) {
  const { code } = state, at = book.LESSONS.indexOf(l), next = book.LESSONS[at + 1] ?? book.LESSONS[0], loved = code.faves.includes(l.id), points = (list) => `<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<article class="full reading stack">${back('#code', 'The Daily Code')}<header><p class="eyebrow">${ICON.code} ${esc(book.PILLARS[l.pillar][0])} · ${fact(l)}</p><h1>${esc(l.title)}</h1></header>
    <p class="lead">${esc(l.say)}</p>
    <section class="card stack"><div class="stack tight"><h2>For example</h2><p>${esc(l.example)}</p></div><div class="stack tight"><h2>Why it matters</h2><p>${esc(l.why)}</p></div></section>
    <div class="twins"><section class="card stack tight"><h2>Do</h2>${points(l.does)}</section><section class="card stack tight"><h2>Better not</h2>${points(l.avoid)}</section></div>
    <section class="card timing stack tight"><h2>Try it today</h2><p>${esc(l.action)}</p></section>
    <section class="card stack" id="quiz"><h2>A quick question</h2><p>${esc(l.quiz.ask)}</p><div class="stack tight">${l.quiz.options.map((o, i) => button(esc(o), 'codeAnswer', { data: { index: i }, key: `a${i}`, cls: 'option' })).join('')}</div><p role="status" id="code-because"></p></section>
    <p class="muted small"><strong>It depends where you are.</strong> ${esc(l.context)}</p>
    <div class="row wrap start">${button(code.done[l.id] ? 'Mark as not read' : 'Mark as read', 'codeRead', { data: { id: l.id }, key: 'code-read', cls: code.done[l.id] ? '' : 'accent' })}${button(`${ICON.heart} ${loved ? 'Favourite' : 'Add to favourites'}`, 'codeFave', { data: { id: l.id }, key: `f-${l.id}`, cls: 'heart', attrs: `aria-pressed="${loved}" aria-label="Favourite: ${esc(l.title)}"` })}</div>
    <a class="link" href="#code/${next.id}">Next: ${esc(next.title)} ${ICON.arrow}</a></article>`;
}
export function codeScreen(ctx) {
  if (!book) return `<header class="full"><h1>The Daily Code</h1><p class="muted" role="status">${failed ? "The lessons couldn't be loaded. Connect to the internet once and open this page again." : 'Opening the lessons…'}</p></header>`;
  const id = chosen(), l = id && book.LESSONS.find((x) => x.id === id);
  if (l) return lesson(ctx.state, l);
  if (id?.startsWith(DOOR) && Object.hasOwn(book.PILLARS, id.slice(DOOR.length))) return door(ctx.state, id.slice(DOOR.length));
  return id?.startsWith(PATH) && Object.hasOwn(book.COLLECTIONS, id.slice(PATH.length)) ? path(ctx.state, id.slice(PATH.length)) : overview(ctx);
}
export function codeActions({ store, render, today }) {
  const list = () => { const open = browsing(), html = open ? found(store.state) : ''; $('#code-list').innerHTML = html; $('#code-list').hidden = !open; $('#code-home').hidden = open; $('#code-count').textContent = open ? matches(html) : ''; };
  return {
    /** Loads the lessons when the screen or the daily suggestion needs them, and remembers where someone was reading. */
    async open(onScreen) {
      if (!book && (onScreen || store.state?.code.daily)) { try { failed = false; book = await (wanted ??= import('../data/lessons.js')); } catch { failed = true; wanted = null; } render(); }
      const id = onScreen && chosen();
      if (id && book?.LESSONS.some((l) => l.id === id) && store.state.code.last !== id) store.update((s) => ({ ...s, code: { ...s.code, last: id } }));
    },
    input(target) { if (target.id !== 'code-search') return; view.text = target.value; list(); },
    change(target) {
      const field = target.closest('[data-code]')?.dataset.code;
      if (field === 'show') { view.show = target.value; list(); } else if (field === 'daily') store.update((s) => ({ ...s, code: { ...s.code, daily: target.checked } }));
      return !!field || target.id === 'code-search';
    },
    actions: {
      codeNext() { view.skip++; render(); },
      codeRead({ id }) { store.update((s) => toggleRead(s, id, today())); },
      codeFave({ id }) { store.update((s) => toggleFave(s, id)); },
      /** Only a thought to take along. The answer isn't stored or scored. */
      codeAnswer({ index }) {
        const { quiz } = book.LESSONS.find((l) => l.id === chosen()), right = Number(index) === quiz.answer;
        document.querySelectorAll('#quiz .option').forEach((b, i) => { b.setAttribute('aria-pressed', String(i === Number(index))); b.classList.toggle('best', i === quiz.answer); });
        $('#code-because').textContent = `${right ? 'Yes.' : `Another way to see it: “${quiz.options[quiz.answer]}”.`} ${quiz.because}`;
      },
    },
  };
}
