import { CATEGORIES, CURRENCIES } from '../domain/budgetEngine.js';
import { isDay, isMonth } from '../domain/dates.js';
import { QUEST_TYPES } from '../domain/quests.js';
import { MOST_TODOS, TODO_MAX } from '../domain/todos.js';
import { LENGTHS, MOST_CHALLENGES, OWN, cleanName, isKind } from '../domain/challenges.js';
import { LIFE, MOST_PER_KIND } from '../domain/life.js';
import { ACTIVITIES, LONGEST } from '../domain/session.js';

export const VERSION = 8;
export const THEMES = ['system', 'light', 'dark'];
/** The six looks. Everyone can use all of them, and Basic is the start for everyone. Day and night work with each. */
export const PALETTES = { basic: 'Basic', honey: 'Honey & Cream', ocean: 'Ocean Blue', rose: 'Rose & Terracotta', sage: 'Sage Garden', lavender: 'Lavender' };
export const SOUNDS = { rain: 'Rain', wind: 'Wind', forest: 'Forest', stream: 'Flowing water', ocean: 'Ocean waves', fire: 'Fireplace', night: 'Night', drift: 'Soft tones', breath: 'Slow breathing' };
export const OPTIONS = {
  goal: { muscle: 'Build muscle', fat_loss: 'Lose fat', strength: 'Get stronger', active: 'Stay active' },
  experience: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
  place: { home: 'Home', gym: 'Gym', hybrid: 'Both (hybrid)' },
  history: { new: 'Hardly ever', back: 'I used to, not lately', some: 'Once or twice a week', regular: 'Most weeks, 3 times or more', years: 'Regularly for years' },
  sessionMinutes: { 15: '15 min', 30: '30 min', 45: '45 min', 60: '1 hour' },
  injuries: { knee: 'Knee', lower_back: 'Lower back', shoulder: 'Shoulder', wrist: 'Wrist', neck: 'Neck', elbow: 'Elbow', hip: 'Hip', ankle: 'Ankle' },
  equipment: { chair: 'Sturdy chair', bench: 'Bench', dumbbells: 'Dumbbells', band: 'Resistance band', step: 'Sturdy step' },
};
export const PERSON = {
  focus: { body: 'Body and training', mind: 'Mind and learning', money: 'Money', routine: 'Daily routine' },
  minutes: { 15: '15 min', 30: '30 min', 60: '1 hour', 90: '1.5 hours' },
  style: { gentle: 'Gentle', direct: 'Direct' },
  barrier: { time: 'Too little time', energy: 'Low energy', bored: 'I get bored', unsure: "I don't know where to start" },
};
export const newPerson = () => ({ name: '', focus: null, minutes: 30, style: 'gentle', barrier: null, asked: false });
export const LIMITS = { age: [13, 100], height: [100, 250], weight: [25, 350], daysPerWeek: [1, 6] };

export const emptyState = (today, currency = 'INR') => ({
  version: VERSION, demo: false, startedDay: today,
  settings: { currency, theme: 'system', palette: 'basic', budget: 0, chime: false, notify: false, units: 'metric', dates: 'day', sound: null, volume: 50, meditation: 5, askTick: false, gameSound: null, hideStreaks: false },
  profile: null,
  quests: [], completions: {}, surprises: {}, timer: null,
  workout: null, workoutLogs: [],
  /** session: the activity being timed. sessions: what the user confirmed. */
  session: null, sessions: [],
  life: [],
  /** One-time tasks for a day. They earn nothing and cost nothing. */
  todos: [],
  /** Days off and low days. Neither says why. */
  pauses: [], easy: {},
  /** A few days of one small thing. See challenges.js. */
  challenges: [],
  /** The Daily Code: when a lesson was finished, favourites, the last one opened, and whether MIND may suggest one a day. */
  code: { done: {}, faves: [], last: null, daily: false },
  /** The week the user edited, or null while SWARTHH suggests one. own: exercises they added by name. */
  routine: null, own: [],
  expenses: [], bills: [], noSpend: {}, budgetDays: {}, budgetChecked: null,
  ledger: [], bosses: {},
  // The day of the last backup file the user confirmed, and of the last "Later".
  backup: { last: null, snoozed: null },
  person: newPerson(),
  /** Days SWARTHH was open. Without this, a day nobody recorded would look like a day of missed habits. */
  seen: {},
  goals: [],
  /** answers: what the user said about recommendations. times: chosen times by recommendation. notes: evening reviews saved on purpose. */
  mind: { answers: [], times: {}, notes: {} },
  /** Favourites and writing the user asked to keep. Moods are never stored. */
  reset: { kit: [], notes: [], messages: [], played: null },
});
/** Whether there is anything a person would mind losing. */
export const hasData = (s) => [s.todos, s.challenges, s.bills, s.own, s.reset.messages, s.reset.kit, s.code.faves, Object.keys(s.code.done), Object.keys(s.mind.notes)].some((x) => x?.length) || !!(s.session || s.workout || s.routine) || s.quests.length + s.expenses.length + s.workoutLogs.length + s.ledger.length + s.goals.length + s.reset.notes.length + s.sessions.length + s.life.length > 0 || s.profile !== null || s.settings.budget > 0;
export const newId = () => crypto.randomUUID().slice(0, 13);

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const list = (v) => (Array.isArray(v) ? v : []);
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const within = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const whole = (v, min, max) => Number.isInteger(v) && within(v, min, max);
const idOk = (v) => typeof v === 'string' && /^[\w:-]{1,80}$/.test(v) && v !== '__proto__';
export const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const uniqueBy = (xs) => [...new Map(xs.map((x) => [x.id, x])).values()];
const dayMap = (v, fix) => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => isDay(k)).map(([k, x]) => [k, fix(x)]).filter(([, x]) => x));
const pastDay = (v, today) => (isDay(v) && v <= today ? v : null);
const weekdays = (v) => [...new Set(list(v).filter((d) => whole(d, 1, 7)))].sort();

const recId = (v) => typeof v === 'string' && /^[a-z]+(:[\w-]{1,80})?$/.test(v);
export function cleanPerson(p) {
  const pick = (k, fallback) => (Object.hasOwn(PERSON[k], p?.[k]) ? p[k] : fallback);
  return { name: text(p?.name, 40), focus: pick('focus', null), minutes: Number(pick('minutes', 30)), style: pick('style', 'gentle'), barrier: pick('barrier', null), asked: p?.asked === true };
}
export function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  const num = (k) => (within(p[k], ...LIMITS[k]) ? p[k] : null);
  const pick = (k, fallback) => (Object.hasOwn(OPTIONS[k], p[k]) ? p[k] : fallback);
  return {
    age: num('age'), height: num('height'), weight: num('weight'), daysPerWeek: whole(p.daysPerWeek, ...LIMITS.daysPerWeek) ? p.daysPerWeek : 3,
    history: pick('history', null), sessionMinutes: Object.hasOwn(OPTIONS.sessionMinutes, p.sessionMinutes) ? Number(p.sessionMinutes) : null, caution: p.caution === true,
    goal: pick('goal', 'active'), experience: pick('experience', 'beginner'), place: pick('place', 'home'),
    injuries: list(p.injuries).filter((x) => Object.hasOwn(OPTIONS.injuries, x)), equipment: list(p.equipment).filter((x) => Object.hasOwn(OPTIONS.equipment, x)),
  };
}
const cleanClock = (c) => (within(c?.elapsed, 0, 1e9) && (c.startedAt === null || Number.isFinite(c.startedAt)) ? { startedAt: c.startedAt, elapsed: c.elapsed } : null);
/** Text ids, such as lesson names. */
const slug = (v) => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v);
const kindOf = (v) => (Object.hasOwn(ACTIVITIES, v) ? v : 'other');
function cleanSession(v, goalIds) {
  const clock = cleanClock(v), steps = list(v?.steps).filter((s) => whole(s?.ms, 1000, LONGEST * 60_000)).slice(0, 60).map((s) => ({ name: text(s.name, 60) || 'Activity', kind: s.kind === 'rest' ? 'rest' : 'work', ms: s.ms }));
  return clock && idOk(v.id) ? { id: v.id, kind: kindOf(v.kind), title: text(v.title, 60) || 'Activity', steps, goalId: goalIds.has(v.goalId) ? v.goalId : null, calm: v.kind === 'meditation' && slug(v.calm?.kind) ? { kind: v.calm.kind, breath: v.calm.breath === true, place: idOk(v.calm.place) ? v.calm.place : null } : null, ...clock } : null;
}
function cleanLife(v) {
  const count = {}, out = [];
  for (const x of uniqueBy(list(v).filter((x) => idOk(x?.id) && Object.hasOwn(LIFE, x.kind) && text(x.text, LIFE[x.kind].max)))) {
    if (LIFE[x.kind].one ? x.id !== x.kind : Object.hasOwn(LIFE, x.id)) continue;
    if ((count[x.kind] = (count[x.kind] ?? 0) + 1) <= MOST_PER_KIND) out.push({ id: x.id, kind: x.kind, text: text(x.text, LIFE[x.kind].max) });
  }
  return out;
}
const cleanSet = (s) => idOk(s?.exerciseId) && whole(s.reps, 1, 999) && within(s.weight ?? 0, 0, 999);
const cleanPlan = (v) => list(v).filter((p) => idOk(p?.exerciseId) && whole(p.sets, 1, 10) && whole(p.rest, 0, 600))
  .map((p) => ({ exerciseId: p.exerciseId, sets: p.sets, reps: text(p.reps, 20), rest: p.rest }));

function cleanRoutine(v) {
  const days = uniqueBy(list(v?.days).filter((d) => idOk(d?.id)).slice(0, 7).map((d) => ({ id: d.id, title: text(d.title, 60) || 'Workout', place: d.place === 'gym' ? 'gym' : 'home', items: cleanPlan(d.items).slice(0, 15) }))).filter((d) => d.items.length);
  return days.length ? { days } : null;
}
/** Keeps every valid record and drops malformed ones. Expects data already migrated to the current version. */
export function sanitize(raw, today) {
  const bills = uniqueBy(list(raw.bills).filter((b) => idOk(b?.id) && Number.isSafeInteger(b.amount) && b.amount > 0 && isMonth(b.from)).map((b) => ({
    id: b.id, name: text(b.name, 80) || 'Bill', category: CATEGORIES.includes(b.category) ? b.category : 'Bills', amount: b.amount, day: whole(b.day, 1, 31) ? b.day : 1,
    from: b.from, until: isMonth(b.until) ? b.until : null, skipped: list(b.skipped).filter(isMonth),
  }))), billIds = new Set(bills.map((b) => b.id));
  const quests = uniqueBy(list(raw.quests).filter((q) => idOk(q?.id) && text(q.name, 60) && QUEST_TYPES.includes(q.type)).map((q) => ({
    id: q.id, name: text(q.name, 60), type: q.type, target: whole(q.target, 1, 180) ? q.target : 10, archived: q.archived === true, reminder: isTime(q.reminder) ? q.reminder : null, unit: text(q.unit, 20), resumeDays: q.archived === true && weekdays(q.resumeDays).length ? weekdays(q.resumeDays) : null,
    schedule: list(q.schedule).filter((e) => isDay(e?.from)).map((e) => ({ from: e.from, days: weekdays(e.days) })).sort((a, b) => (a.from < b.from ? -1 : 1)),
  })).filter((q) => q.schedule.length));
  const goals = uniqueBy(list(raw.goals).filter((g) => idOk(g?.id) && text(g.name, 80) && isDay(g.start)).map((g) => ({
      id: g.id, name: text(g.name, 80), focus: Object.hasOwn(PERSON.focus, g.focus) ? g.focus : 'routine', start: g.start, due: isDay(g.due) && g.due >= g.start ? g.due : null, minutes: whole(g.minutes, 5, 180) ? g.minutes : 20,
      stages: uniqueBy(list(g.stages).filter((x) => idOk(x?.id) && text(x.name, 100)).slice(0, 20).map((x) => ({ id: x.id, name: text(x.name, 100), done: isDay(x.done) ? x.done : null }))), closed: isDay(g.closed) ? g.closed : null,
    })).filter((g) => g.stages.length)), goalIds = new Set(goals.map((g) => g.id)), questIds = new Set(quests.map((q) => q.id));
  const s = obj(raw.settings), t = raw.timer, w = raw.workout, rest = cleanClock(w?.rest), held = cleanClock(w?.timed);
  return {
    version: VERSION, demo: raw.demo === true, startedDay: isDay(raw.startedDay) ? raw.startedDay : today,
    settings: { currency: CURRENCIES.includes(s.currency) ? s.currency : 'INR', theme: THEMES.includes(s.theme) ? s.theme : 'system', palette: Object.hasOwn(PALETTES, s.palette) ? s.palette : 'basic', notify: s.notify === true, sound: Object.hasOwn(SOUNDS, s.sound) ? s.sound : null, volume: whole(s.volume, 0, 100) ? s.volume : 50, meditation: whole(s.meditation, 1, 180) ? s.meditation : 5, budget: whole(s.budget, 0, 1e13) ? s.budget : 0, chime: s.chime === true, units: s.units === 'imperial' ? 'imperial' : 'metric', dates: s.dates === 'month' ? 'month' : 'day', askTick: s.askTick === true, gameSound: typeof s.gameSound === 'boolean' ? s.gameSound : null, hideStreaks: s.hideStreaks === true },
    profile: cleanProfile(raw.profile),
    quests,
    completions: Object.fromEntries(quests.map((q) => [q.id, dayMap(obj(raw.completions)[q.id], (c) => (c && typeof c === 'object' ? { done: c.done === true, ...(whole(c.at, 0, 1439) ? { at: c.at } : {}), ...(whole(c.minutes, 0, 1440) ? { minutes: c.minutes } : {}), ...(whole(c.count, 1, 200) ? { count: c.count } : {}) } : null))])),
    surprises: dayMap(raw.surprises, (x) => x === true),
    timer: quests.some((q) => q.id === t?.questId) && within(t.elapsed, 0, 1e9) && (t.startedAt === null || Number.isFinite(t.startedAt)) ? { questId: t.questId, startedAt: t.startedAt, elapsed: t.elapsed } : null,
    workout: w && isDay(w.day) && (cleanPlan(w.plan).length || list(w.swaps).length) ? { day: w.day, title: text(w.title, 60), plan: cleanPlan(w.plan), sets: list(w.sets).filter(cleanSet), swaps: list(w.swaps).filter((x) => idOk(x?.out)).map((x) => ({ out: x.out, in: idOk(x.in) ? x.in : null, joints: list(x.joints).filter((j) => Object.hasOwn(OPTIONS.injuries, j)) })),
      clock: cleanClock(w.clock), at: idOk(w.at) ? w.at : null, rest: rest && whole(w.rest.ms, 0, 3_600_000) ? { ...rest, ms: w.rest.ms } : null, timed: held && idOk(w.timed.exerciseId) ? { ...held, exerciseId: w.timed.exerciseId } : null } : null,
    workoutLogs: uniqueBy(list(raw.workoutLogs).filter((l) => idOk(l?.id) && isDay(l.day)).map((l) => ({ id: l.id, day: l.day, title: text(l.title, 60), sets: list(l.sets).filter(cleanSet), ...(whole(l.minutes, 1, LONGEST) ? { minutes: l.minutes } : {}) }))),
    session: cleanSession(raw.session, goalIds),
    sessions: uniqueBy(list(raw.sessions).filter((x) => idOk(x?.id) && isDay(x.day) && whole(x.minutes, 1, LONGEST)).map((x) => ({ id: x.id, kind: kindOf(x.kind), title: text(x.title, 60) || 'Activity', day: x.day, minutes: x.minutes, planned: within(x.planned, 0.1, LONGEST * 60) ? x.planned : null, distance: whole(x.distance, 1, 1_000_000) ? x.distance : null, goalId: goalIds.has(x.goalId) ? x.goalId : null, questId: questIds.has(x.questId) ? x.questId : null }))),
    life: cleanLife(raw.life),
    todos: uniqueBy(list(raw.todos).filter((t) => idOk(t?.id) && text(t.text, TODO_MAX) && isDay(t.day)).slice(0, MOST_TODOS).map((t) => ({ id: t.id, text: text(t.text, TODO_MAX), day: t.day, done: isDay(t.done) ? t.done : null }))),
    pauses: uniqueBy(list(raw.pauses).filter((p) => idOk(p?.id) && isDay(p.from) && (p.to === null || (isDay(p.to) && p.to >= p.from))).slice(-500).map((p) => ({ id: p.id, from: p.from, to: p.to }))),
    easy: dayMap(raw.easy, (x) => x === true),
    challenges: uniqueBy(list(raw.challenges).filter((c) => idOk(c?.id) && isKind(c.kind) && LENGTHS.includes(c.days) && isDay(c.from) && (c.kind !== OWN || cleanName(text(c.name, 200)))).slice(-MOST_CHALLENGES).map((c) => ({ id: c.id, kind: c.kind, name: c.kind === OWN ? cleanName(text(c.name, 200)) : '', days: c.days, from: c.from, done: Object.fromEntries(Object.entries(dayMap(c.done, (x) => x === true)).sort().slice(0, c.days)), ended: isDay(c.ended) ? c.ended : null }))),
    code: { done: Object.fromEntries(Object.entries(obj(raw.code?.done)).filter(([k, d]) => slug(k) && isDay(d))), faves: [...new Set(list(raw.code?.faves).filter(slug))].slice(0, 500), last: slug(raw.code?.last) ? raw.code.last : null, daily: raw.code?.daily === true },
    routine: cleanRoutine(raw.routine), own: uniqueBy(list(raw.own).filter((x) => idOk(x?.id) && x.id.startsWith('own-') && text(x.name, 60)).map((x) => ({ id: x.id, name: text(x.name, 60) }))),
    expenses: uniqueBy(list(raw.expenses).filter((e) => idOk(e?.id) && Number.isSafeInteger(e.amount) && e.amount > 0 && isDay(e.day)).map((e) => ({
      id: e.id, amount: e.amount, day: e.day, createdDay: isDay(e.createdDay) ? e.createdDay : e.day, note: text(e.note, 80),
      category: CATEGORIES.includes(e.category) ? e.category : 'Other', corrected: e.corrected === true, billId: billIds.has(e.billId) ? e.billId : null, ...(idOk(e.receipt) ? { receipt: e.receipt } : {}), ...(text(e.details, 500) ? { details: text(e.details, 500) } : {}),
    }))),
    bills,
    noSpend: dayMap(raw.noSpend, (x) => x === true),
    budgetDays: dayMap(raw.budgetDays, (x) => (Number.isSafeInteger(x?.allowance) && Number.isSafeInteger(x?.spent) ? { allowance: x.allowance, spent: x.spent, kept: x.kept === true, ...(x.noBudget === true ? { noBudget: true } : {}) } : null)),
    budgetChecked: isDay(raw.budgetChecked) ? raw.budgetChecked : null,
    ledger: uniqueBy(list(raw.ledger).filter((e) => idOk(e?.id) && isDay(e.day) && isDay(e.ref) && whole(e.xp, -1000, 1000) && ['workout', 'reading', 'meditation', 'habit', 'surprise', 'budget', 'boss'].includes(e.source))
      .map(({ id, day, source, ref, xp }) => ({ id, day, source, ref, xp }))),
    bosses: dayMap(raw.bosses, (b) => (whole(b?.hp, 1, 10_000) ? { hp: b.hp, locked: b.locked === true } : null)),
    person: cleanPerson(raw.person), seen: dayMap(raw.seen, (x) => x === true),
    goals,
    mind: {
      answers: list(raw.mind?.answers).filter((a) => recId(a?.id) && isDay(a.day) && ['later', 'wrong'].includes(a.answer)).slice(-200).map(({ id, day, answer }) => ({ id, day, answer })),
      times: Object.fromEntries(Object.entries(obj(raw.mind?.times)).filter(([k, v]) => recId(k) && isTime(v))),
      notes: dayMap(raw.mind?.notes, (n) => { const note = { good: text(n?.good, 300), hard: text(n?.hard, 300), next: text(n?.next, 120) }; return note.good || note.hard || note.next ? note : null; }),
    },
    reset: {
      played: isDay(raw.reset?.played?.day) && whole(raw.reset.played.ms, 0, 86_400_000) ? { day: raw.reset.played.day, ms: raw.reset.played.ms } : null,
      kit: [...new Set(list(raw.reset?.kit).filter((k) => typeof k === 'string' && /^[a-z0-9-]{1,40}$/.test(k)))],
      notes: uniqueBy(list(raw.reset?.notes).filter((n) => idOk(n?.id) && isDay(n.day) && text(n.text, 5000)).map((n) => ({ id: n.id, day: n.day, text: text(n.text, 5000) }))),
      messages: uniqueBy(list(raw.reset?.messages).filter((n) => idOk(n?.id) && text(n.text, 200)).slice(0, 30).map((n) => ({ id: n.id, text: text(n.text, 200) }))),
    },
    backup: { last: pastDay(raw.backup?.last, today), snoozed: pastDay(raw.backup?.snoozed, today) },
  };
}
