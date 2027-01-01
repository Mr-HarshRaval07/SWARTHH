/**
 * Undo works on records, never on whole states. An action is remembered as the list of records it changed,
 * and undoing puts back only those, on top of whatever has happened since.
 * XP, bosses and budget verdicts are not listed here: advance() works them out again from the facts.
 */
const LISTS = ['quests', 'expenses', 'bills', 'workoutLogs', 'goals', 'own', 'sessions', 'life', 'todos', 'pauses', 'challenges'], DAYS = ['surprises', 'noSpend', 'easy'], SINGLE = ['profile', 'timer', 'workout', 'budgetChecked', 'person', 'routine', 'session'];

export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = Object.keys(a), y = Object.keys(b);
  return x.length === y.length && x.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}
const byId = (items) => new Map((items ?? []).map((item, at) => [item.id, { item, at }]));

/** Every record that differs between two states. A missing record is undefined. */
export function changesBetween(before, after) {
  const out = [], note = (c) => { if (!same(c.before, c.after)) out.push(c); };
  for (const name of LISTS) {
    if (before[name] === after[name]) continue;
    const a = byId(before[name] ?? []), b = byId(after[name]);
    for (const key of new Set([...a.keys(), ...b.keys()])) note({ kind: 'list', name, key, before: a.get(key)?.item, after: b.get(key)?.item, at: a.get(key)?.at });
  }
  for (const name of [...DAYS, 'settings']) {
    if (before[name] === after[name]) continue;
    for (const key of new Set([...Object.keys(before[name]), ...Object.keys(after[name])])) note({ kind: 'map', name, key, before: before[name][key], after: after[name][key] });
  }
  if (before.completions !== after.completions) for (const key of new Set([...Object.keys(before.completions), ...Object.keys(after.completions)])) {
    const a = before.completions[key] ?? {}, b = after.completions[key] ?? {};
    if (a !== b) for (const day of new Set([...Object.keys(a), ...Object.keys(b)])) note({ kind: 'completion', name: 'completions', key, day, before: a[day], after: b[day] });
  }
  for (const name of SINGLE) note({ kind: 'single', name, before: before[name], after: after[name] });
  return out;
}

function current(state, c) {
  if (c.kind === 'list') return state[c.name].find((x) => x.id === c.key);
  if (c.kind === 'map') return state[c.name][c.key];
  if (c.kind === 'completion') return state.completions[c.key]?.[c.day];
  return state[c.name];
}
const putKey = (map, key, value) => { const { [key]: _, ...rest } = map; return value === undefined ? rest : { ...rest, [key]: value }; };
function putBack(state, c) {
  if (c.kind === 'map') return { ...state, [c.name]: putKey(state[c.name], c.key, c.before) };
  if (c.kind === 'completion') return { ...state, completions: { ...state.completions, [c.key]: putKey(state.completions[c.key] ?? {}, c.day, c.before) } };
  if (c.kind === 'single') return { ...state, [c.name]: c.before };
  const list = state[c.name];
  if (c.before === undefined) return { ...state, [c.name]: list.filter((x) => x.id !== c.key) };
  if (c.after === undefined) return { ...state, [c.name]: list.toSpliced(Math.min(c.at, list.length), 0, c.before) };
  return { ...state, [c.name]: list.map((x) => (x.id === c.key ? c.before : x)) };
}
/** Newer records that would lose what they belong to, such as ticks on a quest that is about to vanish. */
function orphans(state) {
  const quests = new Set(state.quests.map((q) => q.id)), bills = new Set((state.bills ?? []).map((b) => b.id)), goals = new Set(state.goals.map((g) => g.id));
  return Object.entries(state.completions).filter(([id, days]) => !quests.has(id) && Object.keys(days).length).length
    + (state.timer && !quests.has(state.timer.questId) ? 1 : 0) + state.expenses.filter((e) => e.billId && !bills.has(e.billId)).length
    + [...state.sessions, state.session].filter((s) => s?.goalId && !goals.has(s.goalId)).length;
}

/** Returns the state with only this action reversed, or a problem and no state when that would damage newer work. */
export function reverse(state, changes) {
  if (changes.some((c) => !same(current(state, c), c.after))) return { problem: "That was changed again since, so it can't be undone without losing the newer change." };
  const next = changes.toReversed().reduce(putBack, state);
  if (orphans(next) > orphans(state)) return { problem: "Newer entries depend on that, so it wasn't undone. Nothing was lost." };
  return { state: next };
}
