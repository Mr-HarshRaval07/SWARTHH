import { RANKS, progress, stats } from '../domain/xpEngine.js';
import { CURRENCIES } from '../domain/budgetEngine.js';
import { withUnit } from '../domain/units.js';
import { PROVIDERS, STATUS } from '../auth/providers.js';
import { OPTIONS, PALETTES, PERSON, VERSION } from '../storage/schema.js';
import { goodToKnow } from './learn.js';
import { ICON, button, chips, looks, dateText, esc, plural } from './common.js';
import { savePlace } from './files.js';
import { RELEASE, contactCard } from './contact.js';

function backupCard({ last, days, level }) {
  const on = last && dateText(last, { day: 'numeric', month: 'long', year: 'numeric' }), ago = days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
  return `<section class="card stack" id="backup"><h2>Backup</h2>
    <p>${last ? `Last backup: <strong>${on}</strong>, ${ago}.` : '<strong>No backup saved yet.</strong>'}</p>
    ${level === 'late' ? `<p class="over">${last ? "That's a long time." : `You've been using SWARTHH for ${days} days without one.`} If this browser's data is cleared, everything ${last ? 'since then' : ''} is lost.</p>` : ''}
    <div class="row wrap start">${button('Save backup', 'backup', { cls: level === 'late' || level === 'due' ? 'accent' : '' })}<label class="btn file">Restore backup<input type="file" accept=".json,application/json" data-restore></label></div>
    <p class="muted small">The file is saved ${savePlace()}${last ? `. The last one was named swarthh-backup-${last}.json` : ''}. It holds everything, receipt pictures and private notes included, and it isn't locked with a password. Keep a copy somewhere else too, such as a cloud drive, in case you lose this device. SWARTHH reminds you once a month while it's open.</p></section>`;
}
function appCard(app) {
  const separate = "It may start empty, because some devices keep an installed app's data apart from the browser's. Save a backup first, then restore it there.";
  return `<section class="card stack" id="app"><h2>Use as an app</h2>
    <p>${app.ready ? 'Ready to work offline.' : app.supported ? 'Getting ready to work offline. Stay online for a moment.' : "This browser can't use SWARTHH offline."}</p>
    ${app.installed ? '<p>You are using the installed app.</p>' : app.canInstall ? `<div>${button('Install SWARTHH', 'install')}</div>`
    : app.apple ? `<p>To install it, open this page in Safari, tap Share, then "Add to Home Screen". ${separate}</p>` : `<p>To install it, look for "Install" or "Add to Home screen" in your browser's menu. ${separate}</p>`}
    <p class="muted small">Installing doesn't protect your data. Clearing browser data can still erase it, so keep saving backups.</p></section>`;
}

const milestoneCard = (list) => { const got = list.filter((m) => m.earned), next = list.filter((m) => !m.earned && m.have > 0).sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 3); return `<section class="card stack" id="milestones"><div class="row"><h2>Milestones</h2><span class="muted num">${got.length} of ${list.length}</span></div>${got.length ? `<ul class="wins">${got.map((m) => `<li>${ICON.star}${m.name}</li>`).join('')}</ul>` : '<p class="muted">Your first one is closer than you think.</p>'}${next.map((m) => `<div><div class="row small"><span>${m.name}</span><span class="num muted">${m.have.toLocaleString()} of ${m.need.toLocaleString()}</span></div><div class="meter"><i style="width:${(m.have / m.need) * 100}%"></i></div></div>`).join('')}</section>`; };
export function profileScreen({ pictures, milestones, state, storageSize, copies, history, app, backup }) {
  const p = progress(state), st = stats(state), profile = state.profile, most = Math.max(10, ...Object.values(st));
  const food = ['water', 'protein', 'wholefood'].map((id) => state.quests.find((q) => q.id === id && !q.archived)).filter(Boolean);
  const facts = profile && [['Goal', OPTIONS.goal[profile.goal]], ['Experience', OPTIONS.experience[profile.experience]], ['Trains', `${OPTIONS.place[profile.place]}, ${plural(profile.daysPerWeek, 'day')} a week`],
    ['Injuries', profile.injuries.map((i) => OPTIONS.injuries[i]).join(', ') || 'None'], ['Age', profile.age], ['Height', profile.height && withUnit('height', profile.height, state.settings.units)], ['Weight', profile.weight && withUnit('weight', profile.weight, state.settings.units)]].filter(([, v]) => v);
  return `<h1 class="full">${state.person.name ? esc(state.person.name) : 'Profile'}</h1>
  <section class="hero full"><div class="row"><div><p class="muted">Level ${p.level}</p><p class="big num"><span data-n="${p.xp}">${p.xp.toLocaleString()}</span> XP</p></div><div class="rank r-${p.rank}" aria-label="Rank ${p.rank}">${p.rank}</div></div>
    <ol class="ranks">${RANKS.map((r) => `<li class="${p.level >= r.level ? `got r-${r.rank}` : ''}"><strong>${r.rank}</strong><span class="num">Lv ${r.level}</span></li>`).join('')}</ol>${p.nextRank ? `<p class="small">${(p.nextRank.xp - p.xp).toLocaleString()} XP to Rank ${p.nextRank.rank}</p>` : ''}</section>
  <div class="stack column"><section class="card stack"><div class="row"><h2>Focus and time</h2>${button('Edit', 'person')}</div><p>${state.person.focus ? PERSON.focus[state.person.focus] : 'No focus chosen'}, ${PERSON.minutes[state.person.minutes]} a day</p><div class="row wrap start"><a class="btn accent" href="#life">Open My Life</a>${button('Answer the starting questions again', 'intro')}</div></section>${contactCard()}${milestoneCard(state.settings.hideStreaks ? milestones.filter((m) => !m.id.startsWith('run-')) : milestones)}<section class="card stack"><h2>Stats</h2>${Object.entries(st).map(([name, n]) => `<div style="--c:var(--${name.toLowerCase()})"><div class="row"><span>${name}</span><strong class="num" data-n="${n}">${n}</strong></div><div class="meter tint"><i style="width:${n / most * 100}%"></i></div></div>`).join('')}<p class="muted small">Workouts, reading, meditation and staying in budget each raise one stat.</p></section>
    <section class="card stack"><div class="row"><h2>Your details</h2>${button(profile ? 'Edit' : 'Add', 'profile')}</div>${facts ? `<dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '<p class="muted">Needed for workouts that fit you.</p>'}</section>
    <section class="card stack"><div class="row"><h2>Nutrition habits</h2>${button('Edit', 'nutrition')}</div><p>${food.length ? food.map((q) => (q.type === 'count' ? `${esc(q.name)}: ${q.target} ${esc(q.unit)}` : esc(q.name))).join('<br>') : 'None yet. Add gentle daily check-ins for water, protein and whole foods.'}</p><p class="muted small">General guidance only, not medical or nutrition advice. Follow your doctor if you've been given a fluid or food limit.</p></section></div>
  <div class="stack column"><section class="card stack"><h2>Settings</h2>${looks(PALETTES, state.settings.palette)}<fieldset data-setting="theme"><legend>Day or night</legend>${chips('theme', { system: 'Same as device', light: 'Day', dark: 'Night' }, state.settings.theme)}</fieldset>
      <fieldset data-setting="currency"><legend>Currency</legend>${chips('currency', Object.fromEntries(CURRENCIES.map((c) => [c, c])), state.settings.currency)}</fieldset><p class="muted small">Changing currency doesn't convert amounts.</p>
      <fieldset data-setting="units"><legend>Weights and heights</legend>${chips('units', { metric: 'kg, cm', imperial: 'lb, in' }, state.settings.units)}</fieldset><fieldset data-setting="dates"><legend>Dates</legend>${chips('dates', { day: '29 December', month: 'December 29' }, state.settings.dates)}</fieldset>
      <label class="check"><input type="checkbox" name="askTick" data-setting="askTick" ${state.settings.askTick ? 'checked' : ''}><span>Ask me before a quest is ticked<br><span class="muted small">Without it, you can still tap Undo for a few seconds.</span></span></label>
      <label class="check"><input type="checkbox" name="hideStreaks" data-setting="hideStreaks" ${state.settings.hideStreaks ? 'checked' : ''}><span>Hide streaks<br><span class="muted small">For anyone who feels pressed by them. They are still counted, in case you want them back.</span></span></label>
      <label class="check"><input type="checkbox" name="gameSound" data-setting="gameSound" ${state.settings.gameSound ? 'checked' : ''}><span>Sound in the RESET games</span></label>
      <label class="check"><input type="checkbox" name="chime" data-setting="chime" ${state.settings.chime ? 'checked' : ''}><span>Play a soft chime when a quest is due or a timer ends<br><span class="muted small">Works only while SWARTHH is open.</span></span></label>
      <label class="check"><input type="checkbox" name="notify" data-setting="notify" ${state.settings.notify ? 'checked' : ''}><span>Tell me when a timer ends or a quest is due while I'm in another window<br><span class="muted small">Your browser asks for permission first. The message never says what it is about. It needs SWARTHH to stay open. <a href="#quests">More about reminders</a></span></span></label></section>
    ${state.demo ? '<section class="card stack"><h2>Backup</h2><p>Backups are switched off in the demo. Leave the demo to back up your own data.</p></section>' : backupCard(backup) + appCard(app)}
    ${copies}
    ${history.length ? `<section class="card stack"><h2>Recent changes</h2><p class="muted small">Undo reverses only that change and keeps everything else. This list clears when you close the page.</p><ul class="plain">${history.map((h, i) => `<li class="row"><span class="grow">${esc(h.label)}</span>${button('Undo', 'undoEntry', { data: { index: i } })}</li>`).join('')}</ul></section>` : ''}
    ${goodToKnow('app')}<section class="card stack" id="account"><h2>Account</h2><p>You don't need one. SWARTHH works without signing in, and a backup file moves your data to another device.</p><details id="signin"><summary>Sign-in options</summary><ul class="plain">${PROVIDERS.map((p) => `<li><div class="row"><strong>${p.name}</strong><span class="badge">${STATUS[p.status]}</span></div><p class="muted small">${p.note}</p></li>`).join('')}</ul></details></section>
    <section class="card stack"><h2>Data and reset</h2><dl><dt>SWARTHH</dt><dd>${RELEASE}</dd><dt>Data version</dt><dd>${VERSION}</dd><dt>Stored size</dt><dd>${storageSize}</dd><dt>Receipt pictures</dt><dd>${pictures.count ? `${pictures.count}, ${(pictures.bytes / 1e6).toFixed(1)} MB of 60 MB` : 'None'}</dd><dt>Expenses</dt><dd>${state.expenses.length}</dd><dt>XP entries</dt><dd>${state.ledger.length}</dd></dl>
      <div class="row wrap start">${state.demo ? button('Restart demo', 'restartDemo') : button('See a demo', 'seeDemo') + button('Start fresh', 'wipe', { cls: 'danger' })}</div><p class="small"><a href="#models">Developer: model evaluation</a></p></section></div>`;
}
