import { button, dateText, esc } from './common.js';

const TITLE = { newer: 'Your data is from a newer version', unreadable: "Your saved data can't be read", space: 'There is no room to upgrade safely' };
const WHY = {
  newer: 'This copy of SWARTHH is older than your data, so it could damage it. Nothing can be changed until you choose what to do.',
  unreadable: 'It may be damaged. It is still stored exactly as it was, and nothing can be changed until you choose what to do.',
  space: 'SWARTHH keeps a copy before upgrading your data, and this browser has no space left for one. Save the original as a file first.',
};
/** Shown instead of every screen while the store is locked. */
export function recoveryScreen({ reason, message }) {
  return `<h1 class="full">${TITLE[reason]}</h1>
  <section class="card alert stack full" id="recovery"><p><strong>${esc(message)}</strong></p><p>${WHY[reason]}</p></section>
  <section class="card stack full"><h2>1. Keep the original</h2><p>Do this first. It saves your data as a file, exactly as it is.</p><div>${button('Save original as a file', 'recoverSave', { cls: 'accent' })}</div></section>
  <section class="card stack full"><h2>2. Choose how to continue</h2>
    ${reason === 'newer' ? `<p>The best fix is the newest version of SWARTHH.</p><div>${button('Check for an update', 'recoverUpdate')}</div>` : ''}
    ${reason === 'space' ? `<p>Upgrade your data now. Everything is kept.</p><div>${button('Upgrade my data', 'recoverUpgrade')}</div>` : ''}
    <p>Or replace it. SWARTHH first keeps a safety copy in this browser, listed in Profile.</p>
    <div class="row wrap start"><label class="btn file">Restore a backup file<input type="file" accept=".json,application/json" data-recover></label>${button('Start with empty data', 'recoverFresh', { cls: 'danger' })}</div></section>`;
}

const REASON = { 'before-upgrade': 'Before an upgrade', 'before-restore': 'Before restoring a backup', 'before-start-fresh': 'Before starting fresh', 'before-recovery-newer': 'Data from a newer version', 'before-recovery-unreadable': "Data that couldn't be read", 'before-recovery-space': 'Before an upgrade', unreadable: "Data that couldn't be read" };
export function copiesCard(copies) {
  if (!copies.length) return '';
  return `<section class="card stack"><h2>Safety copies</h2><p class="muted small">Made automatically before big changes. They stay in this browser until you delete them, so they don't replace a backup file.</p>
    <ul class="plain">${copies.map((c) => `<li class="stack tight"><p>${REASON[c.reason] ?? 'Safety copy'}<br><span class="muted small num">${c.at ? `${dateText(c.at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })}, ` : ''}${Math.ceil(c.size / 1024)} KB</span></p>
      <div class="row wrap start">${button('Save as file', 'copySave', { data: { id: c.id } })}${button('Restore', 'copyRestore', { data: { id: c.id } })}${button('Delete', 'copyDelete', { data: { id: c.id }, cls: 'danger' })}</div></li>`).join('')}</ul></section>`;
}
