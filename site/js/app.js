import { demoState } from './data/demo.js';
import { amountLocale, defaultCurrency, money } from './domain/budgetEngine.js';
import { pendingBills } from './domain/bills.js';
import { addMonths, dayKey, monthOf } from './domain/dates.js';
import { toCsv, toIcs } from './domain/exporters.js';
import { categoryModel, unusualExpenses } from './domain/mlModels.js';
import { forecastMonth } from './domain/financeEngine.js';
import { createModels } from './ml/service.js';
import { answer, outlooksFor, recommend } from './mind/orchestrator.js';
import { weeklyReview } from './mind/review.js';
import { find as resetItem } from './reset/content.js';
import { addCount, isDone, isOpen, knowsDays, restore, setCompletion, stampTimes, targetOn } from './domain/quests.js';
import { waiting } from './domain/reminders.js';
import { backupStatus } from './domain/backup.js';
import { streaks } from './domain/streakEngine.js';
import { dropTimer, pauseTimer, startTimer, stopTimer, timeLeft } from './domain/timer.js';
import { goodMemory, milestones } from './domain/encourage.js';
import { lifeOf } from './domain/life.js';
import { addPlay, playLeft } from './reset/limit.js';
import { introSheet } from './ui/intro.js';
import { daySheet } from './ui/planSheet.js';
import { bossView } from './domain/bossEngine.js';
import { XP, progress } from './domain/xpEngine.js';
import { LocalStorageAdapter } from './storage/adapters.js';
import { emptyState, hasData, isTime, newId } from './storage/schema.js';
import { createReceipts } from './storage/receipts.js';
import { createStore } from './storage/store.js';
import { createApp } from './pwa.js';
import { saveFile } from './ui/files.js';
import { copiesCard, recoveryScreen } from './ui/recovery.js';
import { emblem, wordmark } from './ui/logo.js';
import { lifeActions, lifeScreen } from './ui/life.js';
import { timerActions, timerScreen, bigClock, clockText } from './ui/timer.js';
import { restLeft, workoutActions } from './ui/workout.js';
import { meditateActions, meditateScreen } from './ui/meditate.js';
import { codeActions, codeScreen, lessonToday } from './ui/code.js';
import { createAmbient } from './audio/ambient.js';
import { view } from './domain/session.js';
import { elapsed } from './domain/clock.js';
import { goalsScreen } from './ui/goals.js';
import { healthScreen } from './ui/health.js';
import { mindScreen } from './ui/mind.js';
import { modelsScreen } from './ui/models.js';
import { welcomeScreen } from './ui/welcome.js';
import { better } from './ui/better.js';
import { choose, gentleReturn, guide, play, resetScreen, useSound, write } from './ui/reset.js';
import { beatClock, closeClock, openClock, paintClock, runningBar } from './ui/clock.js';
import { $, setDateOrder, ICON, button, countdown, esc, dayText, freeToast, keyOf, memo, refocus } from './ui/common.js';
import { celebrate, enter, floatXp, hitBoss, pop, settle, snapshot } from './ui/effects.js';
import { moneyScreen } from './ui/money.js';
import { profileScreen } from './ui/profile.js';
import { questsScreen } from './ui/quests.js';
import { NUTRITION, billSheet, budgetSheet, confirmSheet, openSheet, expenseSheet, goalSheet, messageSheet, nutritionSheet, personSheet, profileSheet, questSheet, reflectSheet, timeSheet } from './ui/sheets.js';
import { todayScreen } from './ui/today.js';
import { todoActions } from './ui/todo.js';
import { restActions } from './ui/rest.js';
import { contactActions } from './ui/contact.js';
import { challengeActions, challengesScreen } from './ui/challenges.js';
import { clearMind } from './ui/evening.js';
import { isEasy } from './domain/rest.js';
import { MOST_TODOS, addTodo, afterSleep } from './domain/todos.js';
import { learnScreen } from './ui/learn.js';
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
let started = false;
const store = createStore({ adapter: new LocalStorageAdapter(storage, KEY), today, firstState: (day) => (DEMO ? demoState(day, homeCurrency) : emptyState(day, homeCurrency)), finish: (before, after) => stampTimes(before, after, today(), minutesNow()) });

/** Pictures are outside the main data. A redraw after a change keeps their count in Profile right. */
const receipts = createReceipts({ demo: DEMO, onChange: () => { if (started && !store.locked && tab() === 'profile') render(); } });
const pictureIds = (state) => new Set(state.expenses.map((e) => e.receipt).filter(Boolean));
/** `side` screens are in the sidebar on wide screens only. Phones reach them from Today and the header. `null` has no tab. */
const SCREENS = { today: ['Today', todayScreen], quests: ['Quests', questsScreen], challenges: ['Challenges', challengesScreen, 'side'], train: ['Train', trainScreen], money: ['Money', moneyScreen], goals: ['Goals', goalsScreen, 'side'], reset: ['RESET', resetScreen], code: ['Daily Code', codeScreen, 'side'], life: ['My Life', lifeScreen, 'side'], profile: ['Profile', profileScreen, 'side'], mind: ['MIND', mindScreen, null], health: ['Health', healthScreen, null], models: ['Models', modelsScreen, null], timer: ['Timer', timerScreen, null], meditate: ['Meditate', meditateScreen, null], learn: ['Good to know', learnScreen, null] };
const main = $('#main'), toast = $('#toast');
let month = monthOf(today());
/** Where a hybrid user trains today, chosen on the Train screen. Forgotten after the workout. */
let trainAt = null;
function minutesNow() { return new Date().getHours() * 60 + new Date().getMinutes(); }
/** `#code/queues` is the screen `code` with something chosen in it. */
const tab = () => { const id = location.hash.slice(1).split('/')[0]; return Object.hasOwn(SCREENS, id) ? id : 'today'; };

// Streaks and models depend on few fields, so ticking a habit doesn't retrain the expense models.
const getStreaks = memo((quests, completions, pauses, day) => streaks({ quests, completions, pauses }, day));
/** Trained parameters live beside the data under their own key, and training happens in the background. */
const models = createModels({ storage, key: `${KEY}-models`, onChange: () => { if (started && !store.locked && ['today', 'money', 'models'].includes(tab())) render(); } });
const getOutlooks = memo((quests, completions, pauses, seen, model, day, part) => outlooksFor(store.state, model, day, part));
const getReview = memo((quests, completions, pauses, expenses, workoutLogs, mind, day) => weeklyReview(store.state, day));
const getMilestones = memo((quests, completions, pauses, logs, goals, seen, budgetDays, day) => milestones(store.state, getStreaks(quests, completions, pauses, day)));
const getModel = memo(categoryModel), getUnusual = memo(unusualExpenses);
const getForecast = memo((expenses, bills, budget, model, day) => forecastMonth({ expenses, bills, settings: { budget } }, day, model));

function context() {
  const { state } = store, day = today();
  return {
    state, today: day, now: Date.now(), nowMinutes: minutesNow(), month,
    cash: (n) => esc(money(n, state.settings.currency, navigator.language)),
    get streaks() { return getStreaks(state.quests, state.completions, state.pauses, day); },
    part: location.hash.split('/')[1] ?? '', models, trainAt, reason: life.reason,
    get milestones() { return getMilestones(state.quests, state.completions, state.pauses, state.workoutLogs, state.goals, state.seen, state.budgetDays, day); },
    // The outlook only changes with the part of the day, not with every minute.
    get outlooks() { const now = minutesNow(); return getOutlooks(state.quests, state.completions, state.pauses, state.seen, models.current?.habit, day, now < 720 ? 0 : now < 1020 ? 720 : 1020); },
    get forecast() { return getForecast(state.expenses, state.bills, state.settings.budget, models.current?.budget, day); },
    get review() { return getReview(state.quests, state.completions, state.pauses, state.expenses, state.workoutLogs, state.mind, day); },
    get mind() { return recommend({ state, today: day, nowMinutes: minutesNow(), streaks: this.streaks, outlooks: this.outlooks, forecast: this.forecast, lesson: lessonToday(state, day), cash: (n) => money(n, state.settings.currency, navigator.language) }); },
    get unusual() { return getUnusual(state.expenses); },
    get storageSize() { return `${Math.ceil((store.original()?.length ?? 0) / 1024)} KB`; },
    pictures: receipts.info, ambient, meditation: calm.choice,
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
const dark = () => document.documentElement.dataset.theme === 'dark';
/** Name, day/night switch and profile. On wide screens the name is in the sidebar instead. */
function topbar() {
  const name = store.state.person.name, night = dark();
  return `<div class="topbar full"><a href="#today" class="home" aria-label="SWARTHH, go to Today">${wordmark}</a><span class="grow"></span>${ambient.playing ? `<button type="button" class="icon round" data-do="soundStop" data-k="mute" aria-label="Stop the sound" title="Stop the sound">${ICON.sound}</button>` : ''}<button type="button" class="icon round" data-do="theme" data-k="theme" aria-label="${night ? 'Switch to day mode' : 'Switch to night mode'}" title="${night ? 'Day mode' : 'Night mode'}">${night ? ICON.sun : ICON.moon}</button><a class="icon round avatar" href="#profile" aria-label="Profile">${name ? esc([...name][0].toUpperCase()) : ICON.profile}</a></div>`;
}
/** A first visit, before anything exists. */
const isNew = () => !DEMO && !store.state.person.asked && !hasData(store.state);
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function render() {
  const { state } = store, current = tab(), same = main.dataset.tab === current;
  setDateOrder(state.settings.dates);
  document.documentElement.dataset.theme = state.settings.theme === 'system' ? (darkMode.matches ? 'dark' : 'light') : state.settings.theme;
  document.documentElement.dataset.palette = state.settings.palette;
  const active = document.activeElement, inTabs = $('#tabs').contains(active), focused = main.contains(active) || inTabs ? keyOf(active) : null;
  const open = new Set([...main.querySelectorAll('details[open]')].map((d) => d.id)), typed = new Map([...main.querySelectorAll('[data-keep]')].map((i) => [i.id, i.value]));
  const before = same ? snapshot(main) : null;
  if (store.locked) { main.innerHTML = recoveryScreen(store.locked); main.dataset.tab = 'locked'; $('#tabs').innerHTML = ''; document.title = 'SWARTHH'; return; }
  const first = current === 'today' && isNew();
  main.classList.toggle('first', first);
  main.innerHTML = notices() + topbar() + runningBar(state, current) + (first ? welcomeScreen() : SCREENS[current][1](context()));
  if (same) {
    main.querySelectorAll('details').forEach((d) => { d.open = open.has(d.id); });
    main.querySelectorAll('[data-keep]').forEach((i) => { if (typed.has(i.id)) i.value = typed.get(i.id); });
    // The pressed button may be gone now. The title is a better place than nowhere.
    if (!inTabs && focused && !refocus(focused, main)) focusTitle();
  }
  main.dataset.tab = current;
  settle(main, before);
  if (!same) enter(main);
  $('#tabs').innerHTML = `<p class="brand">${emblem}${wordmark}</p>` + Object.entries(SCREENS).filter(([, x]) => x[2] !== null).map(([id, [name, , side]]) => `<a href="#${id}" class="${side ?? ''}" ${id === current ? 'aria-current="page"' : ''}>${ICON[id]}<span>${name}</span></a>`).join('')
    + `<p class="net"><span class="${app.online ? 'on' : 'off'}">${app.online ? 'Online' : 'Offline'}</span>${app.online ? 'Saved on this device' : 'Changes saved on this device'}</p>`;
  if (inTabs) refocus(focused, $('#tabs'));
  showTitle(); paintClock(state);
}
/** Puts the reading and keyboard position on the title of the screen, so a new screen is announced. */
function focusTitle() { const h1 = $('h1', main); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } }
/** `#profile/contact` opens a screen at one of its cards. */
function toPart() { const [screen, part] = location.hash.slice(1).split('/'), title = screen === 'profile' && part === 'contact' && $('#contact h2', main); if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); title.closest('section').scrollIntoView({ block: 'start' }); } }
/** What opened a dialog may have been redrawn meanwhile, so the browser can't return the focus by itself. */
let opener = null;
for (const dialog of [$('#sheet'), $('#stage'), $('#clock')]) dialog.addEventListener('close', () => {
  freeToast(dialog);
  // For a moment the browser can still name a button of the closed dialog, which is just as lost.
  const active = document.activeElement ?? document.body, lost = active === document.body || dialog.contains(active);
  if (!$('dialog[open]') && lost && !refocus(opener, main)) focusTitle();
});
function showTitle() {
  const n = waiting(store.state, today(), minutesNow()).length;
  document.title = `${n ? `(${n}) ` : ''}${SCREENS[tab()][0]} · SWARTHH`;
}

// ---- Messages, undo and sound ----
let toastTimer;
function say(message, undo) {
  clearTimeout(toastTimer);
  ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(toast);
  toast.innerHTML = `<span>${esc(message)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) $('button', toast).onclick = () => { toast.innerHTML = ''; undo(); };
  toastTimer = setTimeout(() => { toast.innerHTML = ''; }, undo ? 8000 : 4000);
}
/** The milestone reached by the last change, so an Undo message can mention it instead of hiding it. */
let milestone = '';
/** Swapping in other data isn't an achievement, so it shouldn't celebrate. */
let quiet = false;
function quietly(run) { quiet = true; try { run(); } finally { quiet = false; } }
/** Runs one action and offers to reverse just that action. Anything done in the meantime stays. */
/** Changes something only if it also reaches the disk. Gives back a function that says so, or null when nothing was kept. */
async function keptFor(change, label) {
  let failed = false; const stop = store.subscribe((e) => { failed ||= !!e.error; }), entry = store.act(change, label);
  await store.saved(); stop();
  if (entry && failed) { store.undo(entry); return null; }
  return entry && (() => say(label, () => undo(entry)));
}
function undoable(change, label, extra = '') { milestone = ''; const entry = store.act(change, label), more = [extra, milestone].filter(Boolean).join('. '); if (entry) say(more ? `${label}. ${more}` : label, () => undo(entry)); }
/** A tick says what happened and what it earned, and can be taken back for a few seconds. */
function ticked(change, label) {
  milestone = ''; const before = progress(store.state).xp, entry = store.act(change, label), xp = progress(store.state).xp - before;
  if (entry) say([label, xp && `${xp > 0 ? '+' : '−'}${Math.abs(xp)} XP`, milestone].filter(Boolean).join('. '), () => undo(entry));
}
/** Some people like to be asked before a tick counts. It is off unless they switch it on. */
function sure(asking, name, run) { if (asking && store.state.settings.askTick) confirmSheet('Is it done?', esc(name[0].toUpperCase() + name.slice(1)), 'Yes, done', run, { danger: false }); else run(); }
function undo(entry) { say(store.undo(entry) ?? `Undone: ${entry.label}`); }
/** Big swaps can't be undone piece by piece, so they keep a safety copy instead. */
function swap(next, reason, message) {
  try { quietly(() => store.replace(next, reason)); models.forget(); models.refresh(store.state, today()); say(message); return true; } catch (error) { say(error.message); return false; }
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
/** After RESET: an optional question, then wherever the user wants to go. */
function comeBack() { gentleReturn({ go: (to) => { choose({ mood: null, support: null }); if (to === 'today') location.hash = 'today'; else if (to === 'done') say('Take care. Everything here can wait until tomorrow.'); render(); } }); }
/** MIND and RESET keep small lists instead of records, so their Undo puts back just that part. */
function undoMind(change, message) { const { mind, reset } = store.state; store.update(change); const after = store.state; say(message, () => { if (store.state.mind !== after.mind || store.state.reset !== after.reset) return say("That changed again since, so it can't be undone."); store.update((s) => ({ ...s, mind, reset })); say('Undone.'); }); }
/** Remembers that SWARTHH was open today, so habits left undone count as missed and other days don't. */
function markSeen() { const day = today(); if (!store.locked && !store.state.seen[day]) store.update((s) => ({ ...s, seen: { ...s.seen, [day]: true } })); }
/** After the data itself is safe, the pictures from the same file follow. */
async function bringPictures(text, next) {
  const ids = pictureIds(next);
  if (!ids.size) return;
  const { added, failed } = await receipts.unpack(JSON.parse(text).receipts, ids);
  if (added || failed) say(`Backup restored, with ${added} receipt ${added === 1 ? 'picture' : 'pictures'}.${failed ? ` ${failed} couldn't be used.` : ''}`);
}
let originalSaved = false;
function recover(next, message) { try { quietly(() => store.recover(next, { originalSaved })); models.forget(); say(message); location.hash = 'today'; markSeen(); } catch (error) { say(error.message); } }

main.addEventListener('input', (e) => { if (e.target.dataset.setting === 'volume') ambient.setVolume(Number(e.target.value)); code.input(e.target); });
async function askNotify() { try { return globalThis.Notification ? await Notification.requestPermission() : 'denied'; } catch { return 'denied'; } }
// ---- Actions ----
const sheetContext = () => ({ store, receipts, today: today(), currency: store.state.settings.currency, model: getModel(store.state.expenses), undoable, locale: amountLocale(store.state.settings.currency, navigator.language), show: (n) => money(n, store.state.settings.currency, navigator.language), saved: (m) => { month = m; } });
const quest = (id) => store.state.quests.find((q) => q.id === id);
const ALL = [1, 2, 3, 4, 5, 6, 7];
const actions = {
  tick({ id, day }) {
    const q = quest(id), done = isDone(store.state, id, day), on = day === today() ? '' : `, ${dayText(day, today()).toLowerCase() === 'yesterday' ? 'yesterday' : dayText(day, today())}`;
    sure(!done, q.name, () => ticked((s) => setCompletion(s, id, day, done ? null : { done: true, ...(q.type === 'reading' || q.type === 'meditation' ? { minutes: targetOn(s, q, day) } : q.type === 'count' ? { count: targetOn(s, q, day) } : {}) }), `${done ? 'Not done' : 'Done'}: ${q.name}${on}`));
  },
  /** Counting up needs no message each time, because "−" is right next to it. Reaching the goal does. */
  count({ id, by }) { const q = quest(id), day = today(), change = (s) => addCount(s, q, day, Number(by)), was = isDone(store.state, id, day); if (!was && isDone(change(store.state), id, day)) ticked(change, `Done: ${q.name}`); else store.update(change); },
  surprise() { const day = today(), was = store.state.surprises[day] === true; sure(!was, 'the surprise quest', () => ticked((s) => { const { [day]: done, ...others } = s.surprises; return { ...s, surprises: done ? others : { ...others, [day]: true } }; }, `${was ? 'Not done' : 'Done'}: surprise quest`)); },
  noSpend() { const day = today(); store.update((s) => { const { [day]: on, ...others } = s.noSpend; return { ...s, noSpend: on ? others : { ...others, [day]: true } }; }); },
  theme() { const next = dark() ? 'light' : 'dark'; store.update((s) => ({ ...s, settings: { ...s.settings, theme: next } })); },
  go({ to }) { location.hash = to; },
  person: () => personSheet(sheetContext()), skipWelcome() { store.update((s) => ({ ...s, person: { ...s.person, asked: true } })); },
  mindLater({ id }) { const day = today(); undoMind((s) => answer(s, id, day, 'later'), 'OK, not today.'); },
  mindWrong({ id }) { const day = today(); undoMind((s) => answer(s, id, day, 'wrong'), "Thanks. It won't be suggested for two weeks."); },
  mindTime: (data) => timeSheet(sheetContext(), data),
  reflect: () => reflectSheet(sheetContext()),
  dropReflection({ day }) { undoMind((s) => { const { [day]: _, ...notes } = s.mind.notes; return { ...s, mind: { ...s.mind, notes } }; }, 'Note deleted.'); },
  goal: (data) => goalSheet(sheetContext(), data),
  stage({ id, stage }) { const day = today(), part = store.state.goals.find((g) => g.id === id).stages.find((x) => x.id === stage); ticked((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, stages: g.stages.map((x) => (x.id === stage ? { ...x, done: x.done ? null : day } : x)) } : g)) }), `${part.done ? 'Not done' : 'Done'}: ${part.name}`); },
  closeGoal({ id }) { const day = today(); undoable((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, closed: day } : g)) }), 'Goal finished. Well done'); },
  dropHealth() { confirmSheet('Delete your health details?', 'Age, height, weight and painful areas are removed from this device. Exercises will no longer be left out for injuries. Older safety copies and backup files still contain them.', 'Delete details', () => undoable((s) => ({ ...s, profile: s.profile && { ...s.profile, caution: false, age: null, height: null, weight: null, injuries: [] }, workout: s.workout && { ...s.workout, swaps: [] } }), 'Health details deleted')); },
  retrain() { models.refresh(store.state, today(), true); render(); },
  resetMood({ id }) { choose({ mood: id }); render(); }, resetSupport({ id }) { if (id === 'out' || id === 'figure') { choose({ support: id }); actions.resetWrite({ id }); } else choose({ support: id }); render(); },
  resetOpen({ id }, then = comeBack) { if (resetItem(id).kind === 'game') play(id, then, { left: () => playLeft(store.state, today()), add: (ms) => { const day = today(); store.update((s) => addPlay(s, day, ms)); } }); else guide(id, then); },
  better() { better({ memory: goodMemory(store.state, today()) ?? lifeOf(store.state, 'memory').at(-1), playing: () => playLeft(store.state, today()) > 0, open: (id, then) => actions.resetOpen({ id }, then), rain: (on) => { if (on) restRain(); else ambient.stop(); }, leave: say, canEase: !isEasy(store.state, today()) && !store.state.timer && store.state.quests.some((q) => isOpen(store.state, q, today()) && !isDone(store.state, q.id, today())), ease: () => actions.easyDay() }); },
  clearMind() {
    const minutes = minutesNow(), day = afterSleep(today(), minutes);
    clearMind({ when: day === today() ? 'after you sleep' : 'tomorrow', room: () => MOST_TODOS - store.state.todos.length, open: (id, then) => actions.resetOpen({ id }, then), rain: restRain, leave: say,
      save: (lines) => keptFor((s) => lines.reduce((next, text) => addTodo(next, { id: newId(), text, day }), s), lines.length === 1 ? 'Written down' : `${lines.length} things written down`) });
  },
  resetAway({ id }) { say(`${resetItem(id).name}. SWARTHH will be here when you return.`); },
  resetWrite({ id }) { write(id, { then: comeBack, save: (n) => { const day = today(); store.update((s) => ({ ...s, reset: { ...s.reset, notes: [...s.reset.notes, { ...n, day }] } })); say('Kept on this device.'); } }); },
  resetMessage: () => messageSheet(sheetContext()),
  keep({ id }) { store.update((s) => ({ ...s, reset: { ...s.reset, kit: s.reset.kit.includes(id) ? s.reset.kit.filter((x) => x !== id) : [...s.reset.kit, id] } })); },
  resetDropMessage({ id }) { undoMind((s) => ({ ...s, reset: { ...s.reset, messages: s.reset.messages.filter((m) => m.id !== id) } }), 'Message removed.'); },
  resetDropNote({ id }) { confirmSheet('Delete this writing?', "It can't be brought back from here.", 'Delete', () => { store.update((s) => ({ ...s, reset: { ...s.reset, notes: s.reset.notes.filter((n) => n.id !== id) } })); say('Deleted.'); }); },
  timerStart({ id }) {
    const { timer } = store.state, now = Date.now();
    if (timer && timer.questId !== id && timeLeft(store.state, now) <= 0) return confirmSheet('One moment', `The timer of “${esc(quest(timer.questId).name)}” ran out. Did you do it?`, 'Yes, count it', () => { store.update((s) => startTimer(s, id, Date.now())); openClock(store.state); }, { danger: false });
    const fresh = timer?.questId !== id; store.update((s) => startTimer(s, id, now)); if (fresh) openClock(store.state);
  },
  timerShow() { openClock(store.state); }, timerHide() { closeClock(); },
  timerPause() { store.update((s) => pauseTimer(s, Date.now())); },
  timerStop() { closeClock(); undoable((s) => stopTimer(s, Date.now()), 'Whole minutes saved'); }, timerDrop() { closeClock(); undoable(dropTimer, 'Timer cancelled. Nothing was counted'); },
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
  restartDemo() { sessionStorage.removeItem(KEY); models.forget(); location.reload(); },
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
  /** One gentle event a day in the user's own calendar, at a time they choose. SWARTHH doesn't need to keep it. */
  dailyReminder() { openSheet('One reminder a day', '<label class="field"><span>Time</span><input type="time" name="time" value="19:00"></label><p>Your calendar app will remind you every day, even when SWARTHH is closed. To stop it, delete the event in your calendar.</p>', (data) => { const time = data.get('time'); if (!isTime(time)) return 'Choose a time.'; saveFile('swarthh-daily-reminder.ics', toIcs([{ id: 'swarthh-daily', name: 'A few minutes for yourself (SWARTHH)', type: 'habit', target: 10, reminder: time, schedule: [{ from: today(), days: ALL }] }], today()), 'text/calendar'); say('Open the calendar file to add the reminder.'); }, { save: 'Get the calendar file' }); },
  trainAt({ place }) { trainAt = place; render(); },
  intro: () => introSheet(sheetContext()), planDay: ({ index }) => daySheet(sheetContext(), { index: Number(index) }),
  planReset() { undoable((s) => ({ ...s, routine: null }), 'SWARTHH suggests your week again'); },
  month({ by }) { month = addMonths(month, Number(by)); render(); },
  payBill({ id }) {
    const day = today(), bill = pendingBills(store.state, monthOf(day)).find((b) => b.billId === id);
    if (bill) undoable((s) => ({ ...s, expenses: [...s.expenses, { id: newId(), amount: bill.amount, category: bill.category, note: bill.note, day, createdDay: day, corrected: false, billId: id }] }), `Bill paid: ${bill.note}, ${money(bill.amount, store.state.settings.currency, navigator.language)}`);
  },
  bill: (data) => billSheet(sheetContext(), data),
  csv() { saveFile(`swarthh-expenses-${today()}.csv`, toCsv(store.state.expenses, store.state.settings.currency), 'text/csv'); },
  async backup({ plain } = {}) {
    const day = today(), ids = plain ? new Set() : pictureIds(store.state);
    let file = store.exportJson(), missing = 0;
    try { const pictures = await receipts.pack(ids); missing = pictureIds(store.state).size - pictures.length; if (pictures.length) file = `${file.slice(0, file.lastIndexOf('}'))},\n"receipts": ${JSON.stringify(pictures)}}`; } catch { return confirmSheet("Your receipt pictures can't be read right now", 'Everything else can still be saved. You can also close this, open SWARTHH again and try once more.', 'Save without pictures', () => actions.backup({ plain: true }), { danger: false }); }
    if (!await saveForSure(`swarthh-backup-${day}.json`, file)) return say("Not confirmed, so this doesn't count as a backup.");
    store.update((s) => ({ ...s, backup: { last: day, snoozed: null } })); say(missing > 0 ? `Backup saved, without ${missing} receipt ${missing === 1 ? 'picture' : 'pictures'}.` : 'Backup saved.');
  },
  backupLater() { const day = today(); store.update((s) => ({ ...s, backup: { ...s.backup, snoozed: day } })); say("OK. You'll be reminded in a week."); },
  expense: (data) => expenseSheet(sheetContext(), data), budget: () => budgetSheet(sheetContext()), quest: (data) => questSheet(sheetContext(), data),
  profile: () => profileSheet(sheetContext()), nutrition: () => nutritionSheet(sheetContext()),
  wipe() { confirmSheet('Start fresh?', 'This clears your quests, workouts, expenses and XP. A safety copy stays in this browser, in Profile, until you delete it. Save a backup file too if you want to keep this data.', 'Start fresh', () => { if (swap(emptyState(today(), store.state.settings.currency), 'before-start-fresh', 'Started fresh. Your old data is under Safety copies in Profile.')) { month = monthOf(today()); location.hash = 'today'; } }); },
};
/** What the feature files need from here. Each of them adds its own actions. */
/** Only says that a timer ended, never what it was for. Works while SWARTHH is open in the background. */
async function notify(words = 'Your timer has reached its next step.', tag = 'timer') {
  if (!store.state.settings.notify || !document.hidden || globalThis.Notification?.permission !== 'granted') return;
  try { const worker = await navigator.serviceWorker?.getRegistration(); if (worker) await worker.showNotification('SWARTHH', { body: words, tag, icon: 'icons/icon-192.png' }); else new Notification('SWARTHH', { body: words, tag }); } catch (error) { console.warn('No notification was shown.', error.name); }
}
const kit = { store, say, undoable, ticked, sure, render, sheetContext, chime, notify, today, trainAt: { take() { const place = trainAt; trainAt = null; return place; } } };
const life = lifeActions(kit);
/** One sound player for the whole site. A redraw keeps its buttons right. */
const ambient = createAmbient({ volume: 50, onChange: () => { if (started && !typing()) render(); } });
const timer = timerActions(kit), workout = workoutActions(kit), calm = meditateActions({ ...kit, timer, ambient }), code = codeActions(kit), todo = todoActions(kit), gentle = restActions(kit), challenge = challengeActions(kit), contact = contactActions(kit);
/** Rain for "Make my day better". It ends with the page it belongs to, unless another sound was already playing. */
function restRain() { if (ambient.playing) return; ambient.play('rain'); $('#stage').addEventListener('close', () => { if (!$('#stage').open) ambient.stop(); }, { once: true }); }
useSound(ambient, () => store.state.settings.sound, { get: () => store.state.settings.gameSound, set: (on) => { store.update((s) => ({ ...s, settings: { ...s.settings, gameSound: on } })); }, volume: () => store.state.settings.volume });
Object.assign(actions, life.actions, timer.actions, workout.actions, calm.actions, code.actions, todo.actions, gentle, challenge, contact);
let touched = null;
main.addEventListener('click', (e) => { const target = e.target.closest('[data-do]'); if (!target) return; const box = target.getBoundingClientRect(); opener = keyOf(target); touched = { x: box.left + Math.min(box.width / 2, 120), y: box.top, key: target.dataset.k, at: Date.now() }; actions[target.dataset.do]({ ...target.dataset }); });
$('#clock').addEventListener('click', (e) => { const target = e.target.closest('[data-do]'); if (target) actions[target.dataset.do]({ ...target.dataset }); });
main.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.dataset.log) workout.log(e.target); else if ('todo' in e.target.dataset) todo.add(); });
main.addEventListener('change', async (e) => {
  if (calm.change(e.target) || code.change(e.target)) return;
  const setting = e.target.closest('[data-setting]')?.dataset.setting;
  if (setting) {
    let value = e.target.type === 'checkbox' ? e.target.checked : ['meditation', 'volume'].includes(setting) ? Number(e.target.value) : setting === 'sound' && e.target.value === 'none' ? null : e.target.value;
    if (setting === 'notify' && value && await askNotify() !== 'granted') { e.target.checked = false; return say("Your browser doesn't allow messages from this site, so nothing changed."); }
    store.update((s) => ({ ...s, settings: { ...s.settings, [setting]: value } }));
    if (setting === 'chime') chime();
  } else if ('restore' in e.target.dataset && e.target.files[0]) {
    try { const text = await e.target.files[0].text(), next = store.parseBackup(text); confirmSheet('Restore this backup?', `It has ${next.quests.length} quests, ${next.expenses.length} expenses and ${next.workoutLogs.length} workouts, and replaces what you have now. A safety copy of your current data is kept.`, 'Restore backup', () => { if (swap(next, 'before-restore', 'Backup restored.')) bringPictures(text, next); }); } catch (error) { say(error.message); }
    e.target.value = '';
  } else if ('recover' in e.target.dataset && e.target.files[0]) {
    try { const text = await e.target.files[0].text(), next = store.parseBackup(text); recover(next, 'Backup restored. The old data is under Safety copies in Profile.'); if (!store.locked) bringPictures(text, next); } catch (error) { say(error.message); }
  }
});
// ---- Clock ----
let shownDay, shownMinute, rang = null, known = new Set();
/** Someone writing on the page or in a form shouldn't have it redrawn under their hands. */
const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '') && !/^(radio|checkbox|range)$/.test(document.activeElement.type) && main.contains(document.activeElement);
const put = (selector, text) => { const at = $(selector); if (at && at.textContent !== text) at.textContent = text; };
function beat() {
  if (store.locked) return;
  const now = Date.now(), { state } = store, day = today(), minute = minutesNow();
  workout.beat();
  calm.beat(now);
  if (timer.beat() && !typing()) render();
  // Time that ran out by itself proves nothing, so the user says whether it counts.
  const over = state.timer?.startedAt && timeLeft(state, now) <= 0 ? `${state.timer.questId}${state.timer.startedAt}` : null;
  if (over && over !== rang) { rang = over; if (timeLeft(state, now) > -60_000) { say(`${quest(state.timer.questId).name}: time's up.`); chime(); notify(); } if (!typing()) render(); else paintClock(state); }
  if (day !== shownDay) { if (month === monthOf(shownDay)) month = monthOf(day); shownDay = day; store.update((s) => s); markSeen(); models.refresh(store.state, day); }
  if (minute !== shownMinute) {
    shownMinute = minute;
    const late = waiting(state, day, minute), fresh = late.filter((w) => !known.has(`${day}${w.quest.id}`));
    known = new Set(late.map((w) => `${day}${w.quest.id}`));
    // Leave the page alone while someone is typing in it.
    if (tab() === 'today' && !typing()) render(); else showTitle();
    const due = fresh.filter((w) => w.status === 'due');
    if (due.length) { say(due.length > 1 ? `It's time for ${due[0].quest.name}, and ${due.length - 1} more.` : `It's time for ${due[0].quest.name}.`); chime(); notify('Something you planned is due.', 'due'); }
  }
  const { timer: quests, session, workout: w } = store.state;
  if (quests) beatClock(store.state);
  if (session) { put('[data-session-clock]', bigClock(session, now)); put('[data-session-total]', clockText(view(session, now).ms)); }
  if (w?.clock) put('[data-work-clock]', clockText(elapsed(w.clock, now)));
  if (w?.rest) put('[data-rest]', countdown(restLeft(w, now)));
  if (w?.timed) put('[data-hold]', clockText(elapsed(w.timed, now)));
}

/** What progress looked like at the last redraw, to spot what was just earned. */
const standing = () => { const { state } = store; return { ...progress(state), boss: bossView(state, today()), earned: getMilestones(state.quests, state.completions, state.pauses, state.workoutLogs, state.goals, state.seen, state.budgetDays, today()).filter((m) => m.earned) }; };
let last = null;
function react(now) {
  const recent = touched && Date.now() - touched.at < 600 ? touched : null;
  if (recent?.key) { const el = [...main.querySelectorAll('[data-k]')].find((x) => x.dataset.k === recent.key); if (el?.getAttribute('aria-pressed') === 'true') pop($('.tick', el)); }
  const fresh = now.earned.filter((m) => !last.earned.some((x) => x.id === m.id) && !(store.state.settings.hideStreaks && m.id.startsWith('run-')))[0];
  if (fresh) { milestone = `Milestone reached: ${fresh.name}`; say(milestone); }
  if (now.xp <= last.xp) return;
  floatXp(now.xp - last.xp, recent ?? { x: innerWidth / 2, y: innerHeight / 2 });
  if (now.boss.monday === last.boss.monday && now.boss.dealt > last.boss.dealt) hitBoss();
  const beaten = now.boss.monday === last.boss.monday && now.boss.defeated && !last.boss.defeated, levelled = now.level > last.level;
  if (now.rank !== last.rank) celebrate(now.rank, `Rank ${now.rank} reached`, beaten ? `${now.boss.name} is defeated too` : `You are now level ${now.level}`, now.rank);
  else if (beaten) celebrate('★', `${now.boss.name} defeated`, `+100 XP${levelled ? `, and you reached level ${now.level}` : ''}`, now.rank);
  else if (levelled) celebrate(now.level, `Level ${now.level} reached`, now.nextRank ? `${(now.nextRank.xp - now.xp).toLocaleString()} XP to Rank ${now.nextRank.rank}` : '', now.rank);
}
// Set up before the data opens, because a locked screen also needs to look for updates.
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
ambient.setVolume(store.state.settings.volume);
markSeen(); render(); started = true; toPart();
if (!store.locked) {
  models.refresh(store.state, today());
  code.open(tab() === 'code');
  // Pictures of deleted expenses go now, unless a safety copy still mentions them.
  receipts.tidy([store.original() ?? '', JSON.stringify(store.state.expenses), ...store.copies().map((c) => store.copyText(c.id) ?? '')]);
}
addEventListener('hashchange', () => { month = monthOf(today()); render(); scrollTo(0, 0); if (!$('dialog[open]')) focusTitle(); toPart(); code.open(tab() === 'code'); });
darkMode.addEventListener('change', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
setInterval(beat, 1000);
navigator.storage?.persist?.();
