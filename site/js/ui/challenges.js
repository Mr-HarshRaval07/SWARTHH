import { CHALLENGES } from '../data/challenges.js';
import { LENGTHS, NAME_MAX, OWN, daysDone, dropChallenge, earlier, ideaFor, isActive, isFinished, linkFor, messageFor, nameOf, openToday, problemWith, readInvite, startChallenge, stopChallenge, tickChallenge } from '../domain/challenges.js';
import { XP } from '../domain/xpEngine.js';
import { newId } from '../storage/schema.js';
import { $, ICON, button, chips, esc, plural } from './common.js';
import { openSheet } from './sheets.js';
import { celebrate } from './effects.js';

const look = (kind) => CHALLENGES[kind] ?? { tint: 'surprise', icon: 'star', about: '' };
const colour = (c) => `style="--c:var(--${look(c.kind).tint})"`, far = (c) => `${daysDone(c)} of ${plural(c.days, 'day')}`;
const tick = (c, today, label) => `<button class="item" data-do="challengeTick" data-id="${esc(c.id)}" data-k="ch${esc(c.id)}" aria-pressed="${!!c.done[today]}"><span class="tick">${ICON.tick}</span><span class="grow">${label}</span></button>`;

function card(c, today) {
  const idea = ideaFor(c, today), over = isFinished(c), name = esc(nameOf(c));
  return `<li class="habit stack tight" ${colour(c)}><h2>${name}</h2><p class="muted small num">${far(c)}${over ? '. Finished!' : ''}</p>
    <div class="meter tint" role="img" aria-label="${far(c)} done"><i style="width:${daysDone(c) / c.days * 100}%"></i></div>${idea ? `<p><strong>Today's idea:</strong> ${esc(idea)}</p>` : ''}
    ${tick(c, today, `<span class="name">Done for today</span><span class="sr">, ${name}</span>`)}
    <div class="row wrap start">${button('Invite a friend', 'challengeInvite', { data: { id: c.id }, attrs: `aria-label="Invite a friend to ${name}"` })}${over ? '' : button('Stop', 'challengeStop', { data: { id: c.id }, cls: 'link small', attrs: `aria-label="Stop ${name}"` })}</div></li>`;
}
/** What someone sees after opening a friend's link. */
function inviteCard(text, state) {
  const c = readInvite(text);
  if (!c) return '<section class="card alert full stack" id="invite"><h2>This invitation can\'t be read</h2><p>Part of the link may be missing. Ask your friend to send it again, or choose a challenge below.</p></section>';
  const problem = problemWith(state, c), idea = CHALLENGES[c.kind]?.ideas[0];
  return `<section class="card full stack" id="invite" ${colour(c)}><p class="muted small">You're invited to a ${c.days}-day challenge</p><h2>${ICON[look(c.kind).icon]} ${esc(nameOf(c))}</h2><p>${esc(look(c.kind).about)} Do it on any ${c.days} days you like. Missing one is fine.</p>${idea ? `<p><strong>It starts with:</strong> ${esc(idea)}</p>` : ''}
    ${problem ? `<p>${problem}</p>` : ''}<div class="row wrap start">${problem ? '' : button("I'm in", 'challengeJoin', { data: { invite: text }, cls: 'accent' })}${button(problem ? 'OK' : 'Not now', 'go', { data: { to: 'challenges' } })}</div>
    <p class="muted small">SWARTHH is free, needs no account and keeps what you do on this device. Your friend won't see your progress here, so tell them how it goes.</p></section>`;
}
export function challengesScreen({ state, today, part }) {
  const now = openToday(state, today), old = earlier(state, today), busy = new Set(state.challenges.filter(isActive).map((c) => c.kind));
  return `<header class="full"><h1>Challenges</h1><p class="muted">A few days of one small thing, alone or with a friend.</p></header>
  ${part ? inviteCard(part, state) : ''}
  ${now.length ? `<ul class="cards full" id="my-challenges">${now.map((c) => card(c, today)).join('')}</ul>` : ''}
  <section class="card stack full"><h2>Start a challenge</h2><ul class="plain" id="pick">${Object.entries(CHALLENGES).map(([kind, c]) => `<li class="row" ${colour({ kind })}><span class="kind-icon">${ICON[c.icon]}</span><span class="grow"><strong>${esc(c.name)}</strong><br><span class="muted small">${esc(c.about)}</span></span>${busy.has(kind) ? '<span class="muted small">Going on</span>' : button('Start', 'challengeNew', { data: { kind }, attrs: `aria-label="Start: ${esc(c.name)}"` })}</li>`).join('')}
    <li class="row" ${colour({ kind: OWN })}><span class="kind-icon">${ICON.star}</span><span class="grow"><strong>Your own</strong><br><span class="muted small">Anything you want to do for a few days.</span></span>${button('Start', 'challengeNew', { data: { kind: OWN }, attrs: 'aria-label="Start your own challenge"' })}</li></ul>
    <p class="muted small">Tick once a day, on any days you like. A missed day costs nothing. A tick earns ${XP.habit} XP, and shares the limit of ${XP.habitsPerDay} rewards a day with your habits.</p></section>
  ${old.length ? `<details id="old-challenges" class="card full"><summary>Earlier challenges (${old.length})</summary><ul class="plain">${old.slice(0, 50).map((c) => `<li class="row"><span class="grow">${esc(nameOf(c))}<br><span class="muted small num">${isFinished(c) ? `Finished, ${plural(c.days, 'day')}` : `${far(c)} done`}</span></span>${c.done[today] ? '' : button('Remove', 'challengeDrop', { data: { id: c.id }, cls: 'link small', attrs: `aria-label="Remove ${esc(nameOf(c))} from this list"` })}</li>`).join('')}</ul></details>` : ''}`;
}
/** On Today, only for challenges that are going on. On a break they wait on their own screen. */
export function challengeCard({ state, today }) {
  const now = openToday(state, today);
  return now.length ? `<section class="card stack" id="challenge-today"><div class="row"><h2>${ICON.people} My challenges</h2><a class="link small" href="#challenges">Open</a></div><ul class="todos">${now.map((c) => `<li class="todo" ${colour(c)}>${tick(c, today, `<span class="name">${esc(nameOf(c))}</span><br><span class="muted small num">${far(c)}</span>${ideaFor(c, today) ? `<br><span class="small">${esc(ideaFor(c, today))}</span>` : ''}`)}</li>`).join('')}</ul></section>` : '';
}
export function challengeActions({ store, say, undoable, ticked, sure, today }) {
  const one = (id) => store.state.challenges.find((c) => c.id === id);
  const begin = (c) => undoable((s) => startChallenge(s, { ...c, id: newId() }, today()), `Started: ${nameOf(c)}`);
  return {
    challengeNew({ kind }) {
      const own = kind === OWN;
      openSheet(own ? 'Your own challenge' : CHALLENGES[kind].name, `${own ? `<label class="field"><span>What will you do each day?</span><input name="name" maxlength="${NAME_MAX}" autocomplete="off" placeholder="Practise guitar for 10 minutes"></label>` : `<p>${esc(CHALLENGES[kind].about)}</p>`}
        <fieldset><legend>How many days?</legend>${chips('days', Object.fromEntries(LENGTHS.map((n) => [n, `${n} days`])), '7')}</fieldset>`, (data) => {
        const c = { kind, name: (data.get('name') ?? '').trim(), days: Number(data.get('days')) }, problem = problemWith(store.state, c);
        if (problem) return problem;
        begin(c);
      }, { save: 'Start' });
    },
    challengeJoin({ invite }) {
      const c = readInvite(invite), problem = problemWith(store.state, c);
      if (problem) return say(problem);
      begin(c); location.hash = 'challenges';
    },
    challengeTick({ id }) {
      const day = today(), c = one(id), was = !!c.done[day];
      sure(!was, nameOf(c), () => {
        ticked((s) => tickChallenge(s, id, day), `${was ? 'Not done' : 'Done'}: ${nameOf(c)}`);
        // A new level may be celebrated already, and one celebration is enough.
        if (!was && one(id) && isFinished(one(id)) && !$('#celebrate').innerHTML) celebrate('★', 'Challenge finished', `${nameOf(c)}, ${plural(c.days, 'day')}`, 'A');
      });
    },
    challengeStop({ id }) { const c = one(id), day = today(); undoable((s) => stopChallenge(s, id, day), `Stopped: ${nameOf(c)}. ${daysDone(c) ? 'What you did still counts' : 'You can start it again any time'}`); },
    /** Today's tick has earned XP, so its record stays until tomorrow. */
    challengeDrop({ id }) { if (one(id).done[today()]) return say('You did this one today. You can remove it tomorrow.'); undoable((s) => dropChallenge(s, id), 'Removed from the list'); },
    /** The user sees and can change every word, and sends it themselves. */
    challengeInvite({ id }) {
      const link = linkFor(one(id), location.origin + location.pathname), can = !!navigator.share, whole = () => `${form.elements.words.value.trim()}\n${link}`.trim();
      const copy = async () => { try { await navigator.clipboard.writeText(whole()); } catch { return "Your browser doesn't allow copying here. Select the message and the link, and copy them yourself."; } say('Copied. Paste it in a chat with your friend.'); };
      const form = openSheet('Invite a friend', `<label class="field"><span>Your message</span><textarea name="words" rows="4" maxlength="400">${esc(messageFor(one(id)))}</textarea></label><p class="small invite-link">${esc(link)}</p>
        <div class="row wrap start"><a class="btn" data-whatsapp target="_blank" rel="noopener noreferrer">Open WhatsApp</a>${can ? '<button type="button" class="btn" data-copy>Copy</button>' : ''}</div>
        <p class="muted small">SWARTHH sends nothing by itself. Your friend gets this message and the link, never your progress.</p>`, async () => {
        if (!can) return copy();
        try { await navigator.share({ text: whole() }); } catch (error) { return error.name === 'AbortError' ? 'Not shared. You can try again, or close this.' : "Sharing didn't work here. Try copying instead."; }
      }, { save: can ? 'Share' : 'Copy the message' });
      const aim = () => { $('[data-whatsapp]', form).href = `https://wa.me/?text=${encodeURIComponent(whole())}`; };
      form.elements.words.addEventListener('input', aim); aim();
      $('[data-copy]', form)?.addEventListener('click', async () => { $('.error', form).textContent = await copy() ?? ''; });
    },
  };
}
