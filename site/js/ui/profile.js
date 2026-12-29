import { RANKS, progress, stats } from '../domain/xpEngine.js';
import { CURRENCIES } from '../domain/budgetEngine.js';
import { OPTIONS, VERSION } from '../storage/schema.js';
import { button, chips, esc, plural } from './common.js';

export function profileScreen({ state, storageSize, copies, history }) {
  const p = progress(state), st = stats(state), profile = state.profile, most = Math.max(10, ...Object.values(st));
  const food = ['water', 'protein', 'wholefood'].map((id) => state.quests.find((q) => q.id === id && !q.archived)).filter(Boolean);
  const facts = profile && [['Goal', OPTIONS.goal[profile.goal]], ['Experience', OPTIONS.experience[profile.experience]], ['Trains', `${OPTIONS.place[profile.place]}, ${plural(profile.daysPerWeek, 'day')} a week`],
    ['Injuries', profile.injuries.map((i) => OPTIONS.injuries[i]).join(', ') || 'None'], ['Age', profile.age], ['Height', profile.height && `${profile.height} cm`], ['Weight', profile.weight && `${profile.weight} kg`]].filter(([, v]) => v);
  return `<h1 class="full">Profile</h1>
  <section class="hero full"><div class="row"><div><p class="muted">Level ${p.level}</p><p class="big num"><span data-n="${p.xp}">${p.xp.toLocaleString()}</span> XP</p></div><div class="rank r-${p.rank}" aria-label="Rank ${p.rank}">${p.rank}</div></div>
    <ol class="ranks">${RANKS.map((r) => `<li class="${p.level >= r.level ? `got r-${r.rank}` : ''}"><strong>${r.rank}</strong><span class="num">Lv ${r.level}</span></li>`).join('')}</ol>${p.nextRank ? `<p class="small">${(p.nextRank.xp - p.xp).toLocaleString()} XP to Rank ${p.nextRank.rank}</p>` : ''}</section>
  <div class="stack column"><section class="card stack"><h2>Stats</h2>${Object.entries(st).map(([name, n]) => `<div style="--c:var(--${name.toLowerCase()})"><div class="row"><span>${name}</span><strong class="num" data-n="${n}">${n}</strong></div><div class="meter tint"><i style="width:${n / most * 100}%"></i></div></div>`).join('')}<p class="muted small">Workouts, reading, meditation and staying in budget each raise one stat.</p></section>
    <section class="card stack"><div class="row"><h2>Your details</h2>${button(profile ? 'Edit' : 'Add', 'profile')}</div>${facts ? `<dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '<p class="muted">Needed for workouts that fit you.</p>'}</section>
    <section class="card stack"><div class="row"><h2>Nutrition habits</h2>${button('Edit', 'nutrition')}</div><p>${food.length ? food.map((q) => (q.type === 'count' ? `${esc(q.name)}: ${q.target} ${esc(q.unit)}` : esc(q.name))).join('<br>') : 'None yet. Add gentle daily check-ins for water, protein and whole foods.'}</p><p class="muted small">General guidance only, not medical or nutrition advice. Follow your doctor if you've been given a fluid or food limit.</p></section></div>
  <div class="stack column"><section class="card stack"><h2>Settings</h2><fieldset data-setting="theme"><legend>Theme</legend>${chips('theme', { system: 'Same as device', light: 'Light', dark: 'Dark' }, state.settings.theme)}</fieldset>
      <fieldset data-setting="currency"><legend>Currency</legend>${chips('currency', Object.fromEntries(CURRENCIES.map((c) => [c, c])), state.settings.currency)}</fieldset><p class="muted small">Changing currency doesn't convert amounts.</p>
      <label class="check"><input type="checkbox" name="chime" data-setting="chime" ${state.settings.chime ? 'checked' : ''}><span>Play a soft chime when a quest is due<br><span class="muted small">Works only while Riseward is open.</span></span></label></section>
    ${state.demo ? '<section class="card stack"><h2>Backup</h2><p>Backups are switched off in the demo. Leave the demo to back up your own data.</p></section>' : `<section class="card stack"><h2>Backup</h2><p>Everything is stored in this browser only. Clearing browser data erases it, so save a backup now and then.</p><div class="row wrap start">${button('Save backup', 'backup')}<label class="btn file">Restore backup<input type="file" accept=".json,application/json" data-restore></label></div></section>`}
    ${copies}
    ${history.length ? `<section class="card stack"><h2>Recent changes</h2><p class="muted small">Undo reverses only that change and keeps everything else. This list clears when you close the page.</p><ul class="plain">${history.map((h, i) => `<li class="row"><span class="grow">${esc(h.label)}</span>${button('Undo', 'undoEntry', { data: { index: i } })}</li>`).join('')}</ul></section>` : ''}
    <section class="card stack"><h2>Cloud sync</h2><p class="muted">Coming soon with Google login. For now, use a backup to move to another device.</p></section>
    <section class="card stack"><h2>Data and reset</h2><dl><dt>Data version</dt><dd>${VERSION}</dd><dt>Stored size</dt><dd>${storageSize}</dd><dt>Expenses</dt><dd>${state.expenses.length}</dd><dt>XP entries</dt><dd>${state.ledger.length}</dd></dl>
      <div class="row wrap start">${state.demo ? button('Restart demo', 'restartDemo') : button('See a demo', 'seeDemo') + button('Start fresh', 'wipe', { cls: 'danger' })}</div></section></div>`;
}
