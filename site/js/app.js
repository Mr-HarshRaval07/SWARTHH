import { EXERCISES, exercise } from './data/exercises.js';
import { demoState } from './data/demo.js';
import { amountLocale, defaultCurrency, money } from './domain/budgetEngine.js';
import { pendingBills } from './domain/bills.js';
import { addMonths, dayKey, monthOf } from './domain/dates.js';
import { toCsv, toIcs } from './domain/exporters.js';
import { categoryModel, forecastMonth, risksToday, trainHabits, unusualExpenses } from './domain/mlModels.js';
import { addCount, isDone, isDue, knowsDays, restore, setCompletion } from './domain/quests.js';
import { waiting } from './domain/reminders.js';
import { backupStatus } from './domain/backup.js';
import { streaks } from './domain/streakEngine.js';
import { pauseTimer, startTimer, stopTimer, timeLeft } from './domain/timer.js';
import { canFinish, nextWorkout } from './domain/workoutFilter.js';
import { bossView } from './domain/bossEngine.js';
import { XP, progress } from './domain/xpEngine.js';
import { LocalStorageAdapter } from './storage/adapters.js';
import { emptyState, newId } from './storage/schema.js';
import { createStore } from './storage/store.js';
import { createApp } from './pwa.js';
import { saveFile } from './ui/files.js';
import { copiesCard, recoveryScreen } from './ui/recovery.js';
import { $, ICON, LOGO, button, countdown, esc, memo } from './ui/common.js';
import { celebrate, enter, floatXp, hitBoss, pop, settle, snapshot } from './ui/effects.js';
import { moneyScreen } from './ui/money.js';
import { profileScreen } from './ui/profile.js';
import { questsScreen } from './ui/quests.js';
import { NUTRITION, billSheet, budgetSheet, confirmSheet, expenseSheet, nutritionSheet, profileSheet, questSheet } from './ui/sheets.js';
import { todayScreen } from './ui/today.js';
import { trainScreen } from './ui/train.js';

const today = () => dayKey(new Date());
const homeCurrency = defaultCurrency(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone);
/** Storage can be switched off completely in some browsers, and even reading it then throws. */
function safeStorage() { try { const s = DEMO ? globalThis.sessionStorage : globalThis.localStorage; s.getItem('x'); return s; } catch { const fail = () => { throw new Error('Storage is blocked'); }; return { length: 0, key: () => null, getItem: () => null, setItem: fail, removeItem() {} }; } }
/**
 * The demo is the same site opened with ?demo. It uses another key in the tab's own temporary storage,
 * so it never even opens the user's data, and it disappears with the tab.
 */
const DEMO = new URLSearchParams(location.search).has('demo'), KEY = DEMO ? 'swarthh-demo' : 'kept';
const storage = safeStorage();
const store = createStore({ adapter: new LocalStorageAdapter(storage, KEY), today, firstState: (day) => (DEMO ? demoState(day, homeCurrency) : emptyState(day, homeCurrency)) });

const SCREENS = { today: ['Today', todayScreen], train: ['Train', trainScreen], quests: ['Quests', questsScreen], money: ['Money', moneyScreen], profile: ['Profile', profileScreen] };
const main = $('#main'), toast = $('#toast');
let month = monthOf(today()), rest = null;
const tab = () => (Object.hasOwn(SCREENS, location.hash.slice(1)) ? location.hash.slice(1) : 'today');
const minutesNow = () => new Date().getHours() * 60 + new Date().getMinutes();

// Streaks and models depend on few fields, so ticking a habit doesn't retrain the expense models.
const getStreaks = memo((quests, completions, day) => streaks({ quests, completions }, day));
/** Learned at most once a day and kept outside the main data, so opening the page again doesn't train again. */
const TRAINED = `${KEY}-trained`;
let trained = null;
function trainedFor(day) {
  if (trained?.day === day) return trained;
  try { trained = JSON.parse(storage.getItem(TRAINED)); } catch { trained = null; }
  if (trained?.day !== day || !trained.status) {
    trained = trainHabits(store.state, day);
    try { storage.setItem(TRAINED, JSON.stringify(trained)); } catch { /* it is only a cache */ }
  }
  return trained;
}
function forgetTraining() { trained = null; try { storage.removeItem(TRAINED); } catch { /* nothing to forget */ } }
const getRisk = memo((quests, completions, day) => { const t = trainedFor(day); return { ...t, risks: risksToday(t, { quests, completions }, day) }; });
const getModel = memo(categoryModel), getUnusual = memo(unusualExpenses);
const getForecast = memo((expenses, bills, budget, day) => forecastMonth({ expenses, bills, settings: { budget } }, day));

function context() {
  const { state } = store, day = today();
  return {
    state, today: day, now: Date.now(), nowMinutes: minutesNow(), month,
    cash: (n) => esc(money(n, state.settings.currency, navigator.language)),
    get streaks() { return getStreaks(state.quests, state.completions, day); },
    get risk() { return getRisk(state.quests, state.completions, day); },
    get forecast() { return getForecast(state.expenses, state.bills, state.settings.budget, day); },
    get unusual() { return getUnusual(state.expenses); },
    get storageSize() { return `${Math.ceil((store.original()?.length ?? 0) / 1024)} KB`; },
    get copies() { return copiesCard(store.copies()); },
    history: store.history, app, backup: backupStatus(state, day),
  };
}
/** What the user should know about the site itself, above every screen. */
function notices() {
  const bar = (text, action = '') => `<div class="demo full row wrap"><span class="grow">${text}</span>${action}</div>`;
  return (DEMO ? bar("This is a demo with invented data. Your own data isn't touched.", button('Leave demo', 'leaveDemo')) : '')
    + (app.update === 'ready' ? bar('A new version of SWARTHH is ready.', button('Update now', 'applyUpdate', { cls: 'accent' })) : '')
    + (app.update === 'working' ? bar('Updating SWARTHH…') : '')
    + (app.update === 'reload' ? bar('SWARTHH was updated in another tab.', button('Reload', 'applyUpdate', { cls: 'accent' })) : '')
    + (app.online ? '' : bar("You're offline. Everything here still works and is saved on this device."));
}
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function render() {
  const { state } = store, current = tab(), same = main.dataset.tab === current;
  document.documentElement.dataset.theme = state.settings.theme === 'system' ? (darkMode.matches ? 'dark' : 'light') : state.settings.theme;
  const focused = document.activeElement?.dataset?.k ?? document.activeElement?.id;
  const open = new Set([...main.querySelectorAll('details[open]')].map((d) => d.id)), typed = new Map([...main.querySelectorAll('[data-keep]')].map((i) => [i.id, i.value]));
  const before = same ? snapshot(main) : null;
  if (store.locked) { main.innerHTML = recoveryScreen(store.locked); main.dataset.tab = 'locked'; $('#tabs').innerHTML = ''; document.title = 'SWARTHH'; return; }
  main.innerHTML = notices() + SCREENS[current][1](context());
  if (same) {
    main.querySelectorAll('details').forEach((d) => { d.open = open.has(d.id); });
    main.querySelectorAll('[data-keep]').forEach((i) => { if (typed.has(i.id)) i.value = typed.get(i.id); });
    if (focused) [...main.querySelectorAll('[data-k], [id]')].find((x) => x.dataset.k === focused || x.id === focused)?.focus({ preventScroll: true });
  }
  main.dataset.tab = current;
  settle(main, before);
  if (!same) enter(main);
  $('#tabs').innerHTML = `<p class="brand">${LOGO}<span>Riseward</span></p>` + Object.entries(SCREENS).map(([id, [name]]) => `<a href="#${id}" ${id === current ? 'aria-current="page"' : ''}>${ICON[id]}<span>${name}</span></a>`).join('');
  showTitle();
}
function showTitle() {
  const n = waiting(store.state, today(), minutesNow()).length;
  document.title = `${n ? `(${n}) ` : ''}${SCREENS[tab()][0]} · Riseward`;
}

// ---- Messages, undo and sound ----
let toastTimer;
function say(message, undo) {
  clearTimeout(toastTimer);
  toast.innerHTML = `<span>${esc(message)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) $('button', toast).onclick = () => { toast.innerHTML = ''; undo(); };
  toastTimer = setTimeout(() => { toast.innerHTML = ''; }, undo ? 8000 : 4000);
}
/** Swapping in other data isn't an achievement, so it shouldn't celebrate. */
let quiet = false;
function quietly(run) { quiet = true; try { run(); } finally { quiet = false; } }
/** Runs one action and offers to reverse just that action. Anything done in the meantime stays. */
function undoable(change, label, more = '') { const entry = store.act(change, label); if (entry) say(more ? `${label}. ${more}` : label, () => undo(entry)); }
function undo(entry) { say(store.undo(entry) ?? `Undone: ${entry.label}`); }
/** Big swaps can't be undone piece by piece, so they keep a safety copy instead. */
function swap(next, reason, message) {
  forgetTraining();
  try { quietly(() => store.replace(next, reason)); say(message); return true; } catch (error) { say(error.message); return false; }
}
let audio;
function chime() {
  if (!store.state.settings.chime) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    [660, 880].forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * 0.18;
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(0.12, at + 0.02); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
      osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + 0.65);
    });
  } catch { /* no sound on this device */ }
}
// Browsers only allow sound after a tap, so get ready on the first one.
addEventListener('pointerdown', () => { if (store.state?.settings.chime) { audio ??= new AudioContext(); audio.resume(); } }, { once: true });

/** Saves a data file. True only when the file is known to exist: the browser proved it, or the user saw it. */
async function saveForSure(name, text) {
  const result = await saveFile(name, text, 'application/json');
  if (result !== 'unknown') return result === 'saved';
  return new Promise((done) => {
    let yes = false;
    confirmSheet('Did the file save?', `Your browser doesn't tell SWARTHH whether it did. Look for ${name} before you answer.`, "Yes, I can see the file", () => { yes = true; }, { danger: false });
    $('#sheet').addEventListener('close', () => done(yes), { once: true });
  });
}
let originalSaved = false;
function recover(next, message) { try { quietly(() => store.recover(next, { originalSaved })); say(message); forgetTraining(); location.hash = 'today'; } catch (error) { say(error.message); } }

// ---- Actions ----
const sheetContext = () => ({ store, today: today(), currency: store.state.settings.currency, model: getModel(store.state.expenses), undoable, locale: amountLocale(store.state.settings.currency, navigator.language), show: (n) => money(n, store.state.settings.currency, navigator.language), saved: (m) => { month = m; } });
const quest = (id) => store.state.quests.find((q) => q.id === id);
const ALL = [1, 2, 3, 4, 5, 6, 7];
const actions = {
  tick({ id, day }) {
    const q = quest(id), done = isDone(store.state, id, day);
    store.update((s) => setCompletion(s, id, day, done ? null : { done: true, ...(q.type === 'reading' || q.type === 'meditation' ? { minutes: q.target } : q.type === 'count' ? { count: q.target } : {}) }));
  },
  count({ id, by }) { store.update((s) => addCount(s, quest(id), today(), Number(by))); },
  surprise() { const day = today(); store.update((s) => { const { [day]: done, ...others } = s.surprises; return { ...s, surprises: done ? others : { ...others, [day]: true } }; }); },
  noSpend() { const day = today(); store.update((s) => { const { [day]: on, ...others } = s.noSpend; return { ...s, noSpend: on ? others : { ...others, [day]: true } }; }); },
  timerStart({ id }) { store.update((s) => startTimer(s, id, Date.now())); },
  timerPause() { store.update((s) => pauseTimer(s, Date.now())); },
  timerStop() { undoable((s) => stopTimer(s, Date.now()), 'Timer stopped. Whole minutes were saved.'); },
  starter() {
    const from = today(), q = (name, type, target, days = ALL) => ({ id: newId(), name, type, target, unit: '', reminder: null, archived: false, resumeDays: null, schedule: [{ from, days }] });
    store.update((s) => ({ ...s, quests: [...s.quests, q('Read a book', 'reading', 10), q('Meditate', 'meditation', 5), q('Workout', 'workout', 10, [1, 3, 5]), ...(s.quests.some((x) => x.id === 'water') ? [] : [{ id: 'water', ...NUTRITION.water, archived: false, resumeDays: null, reminder: null, schedule: [{ from, days: ALL }] }])] }));
  },
  restoreQuest({ id }) {
    const day = today(), q = quest(id), known = knowsDays(q);
    undoable((s) => ({ ...s, quests: s.quests.map((x) => (x.id === id ? restore(x, day) : x)) }), `Quest restored: ${q.name}`, known ? '' : "Its weekdays were never saved, so it's set to every day. Please check them.");
  },
  /** Final on purpose, so there is no Undo. */
  closeDay({ day }) { store.update((s) => ({ ...s, budgetChecked: day })); const v = store.state.budgetDays[day]; if (v) say(v.kept ? `Day closed. Within budget, +${XP.budget} XP.` : 'Day closed. Over the safe amount, so no budget XP.'); },
  seeDemo() { location.href = './?demo'; },
  leaveDemo() { location.href = './'; },
  restartDemo() { sessionStorage.removeItem(KEY); sessionStorage.removeItem(TRAINED); location.reload(); },
  async recoverSave() { originalSaved = await saveForSure(`swarthh-original-${today()}.json`, store.original() ?? ''); say(originalSaved ? 'Original saved as a file.' : 'Not confirmed. Your data is still stored here, unchanged.'); },
  async recoverUpdate() {
    say('Looking for an update…');
    if (await app.check()) app.applyUpdate(); else say(app.online ? 'This is the newest version available here.' : "You're offline, so SWARTHH can't look for an update.");
  },
  applyUpdate() { app.applyUpdate(); }, install() { app.install(); },
  recoverUpgrade() { if (!originalSaved) return say('Save the original as a file first.'); recover(store.parseBackup(store.original()), 'Your data was upgraded.'); },
  recoverFresh() { confirmSheet('Start with empty data?', 'A safety copy of the data you have now stays in this browser, in Profile.', 'Start with empty data', () => recover(emptyState(today(), homeCurrency), 'Started fresh. The old data is under Safety copies in Profile.')); },
  copySave({ id }) { saveFile(`swarthh-safety-copy-${id.match(/\d{4}-\d\d-\d\d/)?.[0] ?? 'older'}.json`, store.copyText(id), 'application/json'); },
  copyRestore({ id }) {
    try { const next = store.parseBackup(store.copyText(id)); confirmSheet('Restore this copy?', 'It replaces what you have now. A safety copy of your current data is kept.', 'Restore', () => swap(next, 'before-restore', 'Safety copy restored.')); } catch (error) { say(error.message); }
  },
  copyDelete({ id }) { confirmSheet('Delete this safety copy?', "It can't be brought back.", 'Delete copy', () => { store.removeCopy(id); render(); say('Safety copy deleted.'); }); },
  undoEntry({ index }) { undo(store.history[index]); },
  ics({ id }) {
    const chosen = id ? [quest(id)] : store.state.quests.filter((q) => !q.archived && q.reminder);
    saveFile('swarthh-quests.ics', toIcs(chosen, today()), 'text/calendar'); say('Open the calendar file to add the alarms.');
  },
  startWorkout() { const day = today(); store.update((s) => { const { title, plan } = nextWorkout(EXERCISES, s.profile, s.workoutLogs.length); return { ...s, workout: { day, title, plan, sets: [], swaps: [] } }; }); scrollTo(0, 0); },
  undoSet({ id }) { store.update((s) => { const i = s.workout.sets.findLastIndex((x) => x.exerciseId === id); return { ...s, workout: { ...s.workout, sets: s.workout.sets.toSpliced(i, 1) } }; }); },
  finishWorkout() {
    const day = today();
    if (!canFinish(store.state.workout)) return;
    rest = null;
    undoable((s) => s.quests.filter((q) => q.type === 'workout' && isDue(q, day)).reduce((n, q) => setCompletion(n, q.id, day, { done: true }),
      { ...s, workout: null, workoutLogs: [...s.workoutLogs, { id: newId(), day, title: s.workout.title, sets: s.workout.sets }] }), 'Workout saved.');
    scrollTo(0, 0);
  },
  discardWorkout() { rest = null; undoable((s) => ({ ...s, workout: null }), 'Workout discarded'); },
  month({ by }) { month = addMonths(month, Number(by)); render(); },
  payBill({ id }) {
    const day = today(), bill = pendingBills(store.state, monthOf(day)).find((b) => b.billId === id);
    if (bill) undoable((s) => ({ ...s, expenses: [...s.expenses, { id: newId(), amount: bill.amount, category: bill.category, note: bill.note, day, createdDay: day, corrected: false, billId: id }] }), `Bill paid: ${bill.note}, ${money(bill.amount, store.state.settings.currency, navigator.language)}`);
  },
  bill: (data) => billSheet(sheetContext(), data),
  csv() { saveFile(`swarthh-expenses-${today()}.csv`, toCsv(store.state.expenses, store.state.settings.currency), 'text/csv'); },
  async backup() {
    const day = today();
    if (!await saveForSure(`swarthh-backup-${day}.json`, store.exportJson())) return say("Not confirmed, so this doesn't count as a backup.");
    store.update((s) => ({ ...s, backup: { last: day, snoozed: null } })); say('Backup saved.');
  },
  backupLater() { const day = today(); store.update((s) => ({ ...s, backup: { ...s.backup, snoozed: day } })); say("OK. You'll be reminded in a week."); },
  expense: (data) => expenseSheet(sheetContext(), data), budget: () => budgetSheet(sheetContext()), quest: (data) => questSheet(sheetContext(), data),
  profile: () => profileSheet(sheetContext()), nutrition: () => nutritionSheet(sheetContext()),
  wipe() { confirmSheet('Start fresh?', 'This clears your quests, workouts, expenses and XP. A safety copy stays in this browser, in Profile, until you delete it. Save a backup file too if you want to keep this data.', 'Start fresh', () => { if (swap(emptyState(today(), store.state.settings.currency), 'before-start-fresh', 'Started fresh. Your old data is under Safety copies in Profile.')) { month = monthOf(today()); location.hash = 'today'; } }); },
};
let touched = null;
main.addEventListener('click', (e) => { const target = e.target.closest('[data-do]'); if (!target) return; const box = target.getBoundingClientRect(); touched = { x: box.left + Math.min(box.width / 2, 120), y: box.top, key: target.dataset.k, at: Date.now() }; actions[target.dataset.do]({ ...target.dataset }); });
main.addEventListener('submit', (e) => {
  e.preventDefault();
  const x = exercise(e.target.dataset.log), data = new FormData(e.target), reps = Number(data.get('reps')), text = (data.get('weight') ?? '').trim(), weight = Number(text.replace(',', '.') || 0);
  if (!Number.isInteger(reps) || reps < 1 || reps > 999) return say(x.hold ? 'Enter the seconds you held.' : 'Enter how many reps you did.');
  if (!(weight >= 0 && weight <= 999)) return say('Enter the weight in kg, like 12.5.');
  const planned = store.state.workout.plan.find((p) => p.exerciseId === x.id);
  rest = { until: Date.now() + planned.rest * 1000 };
  store.update((s) => ({ ...s, workout: { ...s.workout, sets: [...s.workout.sets, { exerciseId: x.id, reps, weight }] } }));
  showRest();
});
main.addEventListener('change', async (e) => {
  const setting = e.target.closest('[data-setting]')?.dataset.setting;
  if (setting) {
    store.update((s) => ({ ...s, settings: { ...s.settings, [setting]: setting === 'chime' ? e.target.checked : e.target.value } }));
    if (setting === 'chime') chime();
  } else if ('restore' in e.target.dataset && e.target.files[0]) {
    try { const next = store.parseBackup(await e.target.files[0].text()); confirmSheet('Restore this backup?', `It has ${next.quests.length} quests, ${next.expenses.length} expenses and ${next.workoutLogs.length} workouts, and replaces what you have now. A safety copy of your current data is kept.`, 'Restore backup', () => swap(next, 'before-restore', 'Backup restored.')); } catch (error) { say(error.message); }
    e.target.value = '';
  } else if ('recover' in e.target.dataset && e.target.files[0]) {
    try { recover(store.parseBackup(await e.target.files[0].text()), 'Backup restored. The old data is under Safety copies in Profile.'); } catch (error) { say(error.message); }
  }
});
function showRest() {
  if (!rest) return;
  const left = rest.until - Date.now();
  if (left <= 0) { rest = null; say('Rest over. Next set.'); chime(); return; }
  clearTimeout(toastTimer);
  if (!$('[data-rest]', toast)) { toast.innerHTML = '<span>Rest <b class="num" data-rest aria-live="off"></b></span><button>Skip</button>'; $('button', toast).onclick = () => { rest = null; toast.innerHTML = ''; }; }
  $('[data-rest]', toast).textContent = countdown(left);
}

// ---- Clock ----
let shownDay, shownMinute, known = new Set();
function beat() {
  if (store.locked) return;
  const now = Date.now(), { state } = store, day = today(), minute = minutesNow();
  showRest();
  if (state.timer?.startedAt && timeLeft(state, now) <= 0) { const name = quest(state.timer.questId).name; store.update((s) => stopTimer(s, now)); say(`${name}: time's up. Well done.`); chime(); }
  if (day !== shownDay) { if (month === monthOf(shownDay)) month = monthOf(day); shownDay = day; store.update((s) => s); }
  if (minute !== shownMinute) {
    shownMinute = minute;
    const late = waiting(state, day, minute), fresh = late.filter((w) => !known.has(`${day}${w.quest.id}`));
    known = new Set(late.map((w) => `${day}${w.quest.id}`));
    if (fresh.some((w) => w.status === 'due')) chime();
    // Leave the page alone while someone is typing in it.
    if (tab() === 'today') render(); else showTitle();
  }
  const left = $('#left');
  if (left && store.state.timer) left.textContent = countdown(timeLeft(store.state, now));
}

/** What progress looked like at the last redraw, to spot what was just earned. */
const standing = () => ({ ...progress(store.state), boss: bossView(store.state, today()) });
let last = null;
function react(now) {
  const recent = touched && Date.now() - touched.at < 600 ? touched : null;
  if (recent?.key) { const el = [...main.querySelectorAll('[data-k]')].find((x) => x.dataset.k === recent.key); if (el?.getAttribute('aria-pressed') === 'true') pop($('.tick', el)); }
  if (now.xp <= last.xp) return;
  floatXp(now.xp - last.xp, recent ?? { x: innerWidth / 2, y: innerHeight / 2 });
  if (now.boss.monday === last.boss.monday && now.boss.dealt > last.boss.dealt) hitBoss();
  const beaten = now.boss.monday === last.boss.monday && now.boss.defeated && !last.boss.defeated, levelled = now.level > last.level;
  if (now.rank !== last.rank) celebrate(now.rank, `Rank ${now.rank} reached`, beaten ? `${now.boss.name} is defeated too` : `You are now level ${now.level}`, now.rank);
  else if (beaten) celebrate('★', `${now.boss.name} defeated`, `+100 XP${levelled ? `, and you reached level ${now.level}` : ''}`, now.rank);
  else if (levelled) celebrate(now.level, `Level ${now.level} reached`, now.nextRank ? `${(now.nextRank.xp - now.xp).toLocaleString()} XP to Rank ${now.nextRank.rank}` : '', now.rank);
}
// Set up before the data opens, because a locked screen also needs to look for updates.
let started = false;
const app = createApp(() => { if (started) { if (app.online !== wasOnline) { wasOnline = app.online; say(app.online ? "You're back online." : "You're offline. SWARTHH still works."); } render(); } });
let wasOnline = app.online;
await store.open();
last = standing();
store.subscribe((event) => {
  if (event.error) return say(event.error);
  if (event.locked && main.dataset.tab === 'locked') return;
  const now = standing();
  render();
  if (!quiet && !event.replaced && !event.undone && !store.locked) react(now);
  last = now;
});
shownDay = today(); shownMinute = minutesNow();
known = new Set(waiting(store.state, shownDay, shownMinute).map((w) => `${shownDay}${w.quest.id}`));
render(); started = true;
addEventListener('hashchange', () => { month = monthOf(today()); render(); scrollTo(0, 0); });
darkMode.addEventListener('change', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
setInterval(beat, 1000);
navigator.storage?.persist?.();
