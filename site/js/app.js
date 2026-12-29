import { EXERCISES, exercise } from './data/exercises.js';
import { demoState } from './data/demo.js';
import { defaultCurrency, money, pendingBills } from './domain/budgetEngine.js';
import { addMonths, dayKey, monthOf } from './domain/dates.js';
import { toCsv, toIcs } from './domain/exporters.js';
import { categoryModel, forecastMonth, habitsAtRisk, unusualExpenses } from './domain/mlModels.js';
import { addCount, isDone, isDue, reschedule, setCompletion } from './domain/quests.js';
import { waiting } from './domain/reminders.js';
import { streaks } from './domain/streakEngine.js';
import { pauseTimer, startTimer, stopTimer, timeLeft } from './domain/timer.js';
import { canFinish, nextWorkout } from './domain/workoutFilter.js';
import { bossView } from './domain/bossEngine.js';
import { progress } from './domain/xpEngine.js';
import { LocalStorageAdapter } from './storage/adapters.js';
import { emptyState, newId } from './storage/schema.js';
import { createStore } from './storage/store.js';
import { $, ICON, LOGO, button, countdown, esc, memo } from './ui/common.js';
import { celebrate, enter, floatXp, hitBoss, pop, settle, snapshot } from './ui/effects.js';
import { moneyScreen } from './ui/money.js';
import { profileScreen } from './ui/profile.js';
import { questsScreen } from './ui/quests.js';
import { NUTRITION, budgetSheet, confirmSheet, expenseSheet, nutritionSheet, profileSheet, questSheet } from './ui/sheets.js';
import { todayScreen } from './ui/today.js';
import { trainScreen } from './ui/train.js';

const today = () => dayKey(new Date());
const homeCurrency = defaultCurrency(navigator.language, Intl.DateTimeFormat().resolvedOptions().timeZone);
/** Storage can be switched off completely in some browsers, and even reading it then throws. */
function safeStorage() { try { return globalThis.localStorage; } catch { const fail = () => { throw new Error('Storage is blocked'); }; return { getItem: () => null, setItem: fail, removeItem() {} }; } }
const store = createStore({ adapter: new LocalStorageAdapter(safeStorage()), today, firstState: (day) => demoState(day, homeCurrency) });

const SCREENS = { today: ['Today', todayScreen], train: ['Train', trainScreen], quests: ['Quests', questsScreen], money: ['Money', moneyScreen], profile: ['Profile', profileScreen] };
const main = $('#main'), toast = $('#toast');
let month = monthOf(today()), rest = null;
const tab = () => (Object.hasOwn(SCREENS, location.hash.slice(1)) ? location.hash.slice(1) : 'today');
const minutesNow = () => new Date().getHours() * 60 + new Date().getMinutes();

// Streaks and models depend on few fields, so ticking a habit doesn't retrain the expense models.
const getStreaks = memo((quests, completions, day) => streaks({ quests, completions }, day));
const getRisk = memo((quests, completions, day) => habitsAtRisk({ quests, completions }, day));
const getModel = memo(categoryModel), getUnusual = memo(unusualExpenses);
const getForecast = memo((expenses, budget, day) => forecastMonth({ expenses, settings: { budget } }, day));

function context() {
  const { state } = store, day = today();
  return {
    state, today: day, now: Date.now(), nowMinutes: minutesNow(), month,
    cash: (n) => esc(money(n, state.settings.currency, navigator.language)),
    get streaks() { return getStreaks(state.quests, state.completions, day); },
    get risk() { return getRisk(state.quests, state.completions, day); },
    get forecast() { return getForecast(state.expenses, state.settings.budget, day); },
    get unusual() { return getUnusual(state.expenses); },
    get storageSize() { return `${Math.ceil(store.exportJson().length / 1024)} KB`; },
  };
}
const darkMode = matchMedia('(prefers-color-scheme: dark)');
function render() {
  const { state } = store, current = tab(), same = main.dataset.tab === current;
  document.documentElement.dataset.theme = state.settings.theme === 'system' ? (darkMode.matches ? 'dark' : 'light') : state.settings.theme;
  const focused = document.activeElement?.dataset?.k ?? document.activeElement?.id;
  const open = new Set([...main.querySelectorAll('details[open]')].map((d) => d.id)), typed = new Map([...main.querySelectorAll('[data-keep]')].map((i) => [i.id, i.value]));
  const before = same ? snapshot(main) : null;
  main.innerHTML = `${state.demo ? `<div class="demo full row wrap"><span>You're looking at demo data.</span>${button('Start fresh', 'fresh')}</div>` : ''}${SCREENS[current][1](context())}`;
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
function undoable(change, message) { const before = store.state; store.update(change); say(message, () => store.replace(before)); }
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

function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

// ---- Actions ----
const sheetContext = () => ({ store, today: today(), currency: store.state.settings.currency, model: getModel(store.state.expenses), undoable, saved: (m) => { month = m; } });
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
    const from = today(), q = (name, type, target, days = ALL) => ({ id: newId(), name, type, target, unit: '', reminder: null, archived: false, schedule: [{ from, days }] });
    store.update((s) => ({ ...s, quests: [...s.quests, q('Read a book', 'reading', 10), q('Meditate', 'meditation', 5), q('Workout', 'workout', 10, [1, 3, 5]), ...(s.quests.some((x) => x.id === 'water') ? [] : [{ id: 'water', ...NUTRITION.water, archived: false, reminder: null, schedule: [{ from, days: ALL }] }])] }));
  },
  restoreQuest({ id }) { const day = today(); store.update((s) => ({ ...s, quests: s.quests.map((q) => (q.id === id ? { ...reschedule(q, q.schedule.findLast((e) => e.days.length)?.days ?? ALL, day), archived: false } : q)) })); },
  ics({ id }) {
    const chosen = id ? [quest(id)] : store.state.quests.filter((q) => !q.archived && q.reminder);
    download('riseward-quests.ics', toIcs(chosen, today()), 'text/calendar'); say('Calendar file ready. Open it to add the alarms.');
  },
  startWorkout() { const day = today(); store.update((s) => { const { title, plan } = nextWorkout(EXERCISES, s.profile, s.workoutLogs.length); return { ...s, workout: { day, title, plan, sets: [] } }; }); scrollTo(0, 0); },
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
  payBill({ index }) {
    const day = today(), bill = pendingBills(store.state, monthOf(day))[index];
    undoable((s) => ({ ...s, expenses: [...s.expenses, { id: newId(), amount: bill.amount, category: bill.category, note: bill.note, day, createdDay: day, corrected: false, recurring: true }] }), `${bill.note || bill.category} logged`);
  },
  csv() { download(`riseward-expenses-${today()}.csv`, toCsv(store.state.expenses, store.state.settings.currency), 'text/csv'); },
  backup() { download(`riseward-backup-${today()}.json`, store.exportJson(), 'application/json'); },
  expense: (data) => expenseSheet(sheetContext(), data), budget: () => budgetSheet(sheetContext()), quest: (data) => questSheet(sheetContext(), data),
  profile: () => profileSheet(sheetContext()), nutrition: () => nutritionSheet(sheetContext()),
  fresh() { quietly(() => undoable((s) => ({ ...emptyState(today(), s.settings.currency), settings: { ...s.settings, budget: 0 } }), 'Demo data cleared')); location.hash = 'today'; },
  demo() {
    const load = () => quietly(() => undoable(() => demoState(today(), homeCurrency), 'Demo data loaded'));
    if (store.state.demo) load(); else confirmSheet('Load demo data?', 'This replaces what you have now. You can undo it for a few seconds. Save a backup first if you want to keep your data.', 'Replace with demo data', load);
  },
  wipe() { confirmSheet('Delete everything?', 'This permanently deletes all your quests, workouts, expenses and XP from this browser. It can’t be undone.', 'Delete everything', () => { month = monthOf(today()); store.deleteAll(homeCurrency); say('Everything was deleted'); location.hash = 'today'; }); },
};
let touched = null;
main.addEventListener('click', (e) => { const target = e.target.closest('[data-do]'); if (!target) return; const box = target.getBoundingClientRect(); touched = { x: box.left + Math.min(box.width / 2, 120), y: box.top, key: target.dataset.k, at: Date.now() }; actions[target.dataset.do]({ ...target.dataset }); });
main.addEventListener('submit', (e) => {
  e.preventDefault();
  const x = exercise(e.target.dataset.log), data = new FormData(e.target), reps = Number(data.get('reps')), text = (data.get('weight') ?? '').trim(), weight = Number(text || 0);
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
    try { const next = store.parseBackup(await e.target.files[0].text()), before = store.state; store.replace(next); say('Backup restored', () => store.replace(before)); } catch (error) { say(error.message); }
    e.target.value = '';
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
const problem = await store.open();
last = standing();
store.subscribe((event) => {
  if (event.error) return say(event.error);
  const now = standing();
  render();
  if (!quiet && !event.replaced) react(now);
  last = now;
});
shownDay = today(); shownMinute = minutesNow();
known = new Set(waiting(store.state, shownDay, shownMinute).map((w) => `${shownDay}${w.quest.id}`));
render();
if (problem) say(problem);
addEventListener('hashchange', () => { month = monthOf(today()); render(); scrollTo(0, 0); });
darkMode.addEventListener('change', render);
document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
setInterval(beat, 1000);
navigator.storage?.persist?.();
