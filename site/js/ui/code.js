import { lessonOfDay, searchLessons, toggleFave, toggleRead } from '../domain/dailyCode.js';
import { $, ICON, button, chips, esc, plural } from './common.js';

/** The lessons are loaded the first time they are needed. The service worker already keeps them for offline use. */
let book = null, wanted = null, failed = false;
const view = { text: '', show: 'all' }, SHOW = { all: 'All', indoor: 'Indoor', outdoor: 'Outdoor', people: 'Relational', self: 'Self', faves: 'Favourites', open: 'Not read yet', done: 'Read' };
const PATH = 'path-', COLOUR = { indoor: 'mind', outdoor: 'wealth', people: 'surprise', self: 'calm' };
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
  const { code } = state, keep = { faves: (l) => code.faves.includes(l.id), done: (l) => !!code.done[l.id], open: (l) => !code.done[l.id] }[view.show] ?? ((l) => view.show === 'all' || l.pillar === view.show);
  const list = searchLessons(book.LESSONS.filter(keep), view.text);
  if (!list.length) return `<p class="card muted">${view.show === 'faves' && !code.faves.length ? 'Tap the heart next to a lesson to keep it here.' : 'No lesson matches. Try another word or choose All.'}</p>`;
  return Object.entries(book.PILLARS).map(([id, [name, line]]) => [name, line, list.filter((l) => l.pillar === id)]).filter(([, , x]) => x.length)
    .map(([name, line, x]) => `<section class="stack tight"><div><h3>${name}</h3><p class="muted small">${line}</p></div><ul class="list">${x.map((l) => row(l, code)).join('')}</ul></section>`).join('');
}
const back = (to, text) => `<a class="link" href="${to}">${ICON.back} ${text}</a>`;

function overview({ state, today }) {
  const list = found(state), { code } = state, { LESSONS, COLLECTIONS } = book, read = LESSONS.filter((l) => code.done[l.id]).length, last = LESSONS.find((l) => l.id === code.last && !code.done[l.id]), daily = lessonToday(state, today);
  const card = (l, label, id) => `<a class="card timing stack tight" id="${id}" href="#code/${l.id}"><span class="eyebrow">${ICON.code} ${label}</span><strong class="big-title">${esc(l.title)}</strong><span class="muted small">${fact(l)}</span></a>`;
  return `<header class="full"><h1>The Daily Code</h1><p class="muted">Small lessons. Better character.</p></header>
  <div class="stack column">${daily ? card(daily, code.done[daily.id] ? "Today's lesson, read" : "Today's lesson", 'code-today') : ''}${last && last !== daily ? card(last, 'Continue reading', 'code-last') : ''}
    <section class="card stack"><p>Ideas for getting on well with others and with yourself. Read what interests you, in any order. Nothing here is graded, and skipping it costs nothing.</p>
      <p class="muted num">${read} of ${LESSONS.length} read</p><label class="check"><input type="checkbox" data-code="daily" data-k="code-daily" ${code.daily ? 'checked' : ''}><span>Suggest one lesson a day</span></label></section>
    <details id="paths" ${innerWidth >= 896 ? 'open' : ''}><summary><h2>Collections</h2></summary><ul class="list">${Object.entries(COLLECTIONS).map(([id, [name, line, ids]]) => `<li><a class="item" href="#code/${PATH}${id}"><span class="grow"><span class="name">${esc(name)}</span><br><span class="muted small">${esc(line)}</span></span><span class="muted small num">${ids.filter((x) => code.done[x]).length} of ${ids.length}</span></a></li>`).join('')}</ul></details></div>
  <section class="stack column" id="lessons"><h2>All lessons</h2><label class="field"><span>Search</span><input type="search" id="code-search" data-k="code-search" autocomplete="off" maxlength="60" value="${esc(view.text)}"></label>
    <div data-code="show" role="group" aria-label="Which lessons to show">${chips('code-show', SHOW, view.show)}</div><p class="sr" role="status" id="code-count">${view.text || view.show !== 'all' ? matches(list) : ''}</p><div class="stack" id="code-list">${list}</div></section>`;
}
function path(state, id) {
  const [name, line, ids] = book.COLLECTIONS[id], list = ids.map((x) => book.LESSONS.find((l) => l.id === x));
  return `<header class="full">${back('#code', 'The Daily Code')}<h1>${esc(name)}</h1><p class="muted">${esc(line)} ${ids.filter((x) => state.code.done[x]).length} of ${ids.length} read.</p></header><section class="full"><ul class="list">${list.map((l) => row(l, state.code)).join('')}</ul></section>`;
}
function lesson(state, l) {
  const { code } = state, at = book.LESSONS.indexOf(l), next = book.LESSONS[at + 1] ?? book.LESSONS[0], loved = code.faves.includes(l.id), points = (list) => `<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<article class="full reading stack">${back('#code', 'The Daily Code')}<header><p class="eyebrow">${ICON.code} ${esc(book.PILLARS[l.pillar][0])} · ${fact(l)}</p><h1>${esc(l.title)}</h1></header>
    <p class="lead">${esc(l.say)}</p>
    <section class="card stack tight"><h2>Why it matters</h2><p>${esc(l.why)}</p></section>
    <section class="card stack tight"><h2>For example</h2><p>${esc(l.example)}</p></section>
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
  return id?.startsWith(PATH) && Object.hasOwn(book.COLLECTIONS, id.slice(PATH.length)) ? path(ctx.state, id.slice(PATH.length)) : overview(ctx);
}
export function codeActions({ store, render, today }) {
  const list = () => { const html = found(store.state); $('#code-list').innerHTML = html; $('#code-count').textContent = matches(html); };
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
