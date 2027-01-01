import { addDays, addMonths, monthEnd, monthOf, weekday } from '../domain/dates.js';
import { advance } from '../domain/game.js';
import { addCount, addMinutes, isDue, setCompletion } from '../domain/quests.js';
import { emptyState } from '../storage/schema.js';

const DAYS = 63;
/** Seeded, so the demo looks the same on every reload of the same day. */
function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const SPENDING = [
  // category, notes, typical amount in whole currency units, chance per day
  ['Food', ['Lunch at canteen', 'Chai and samosa', 'Dinner with friends', 'Groceries', 'Lunch thali'], 120, 0.85],
  ['Transport', ['Metro card', 'Auto to college', 'Bus ticket'], 45, 0.5],
  ['Study', ['Printouts for class', 'Notebook and pens'], 90, 0.12],
  ['Fun', ['Movie ticket', 'Cricket turf booking'], 220, 0.1],
  ['Health', ['Pharmacy', 'Protein bar'], 110, 0.1],
  ['Shopping', ['T-shirt sale', 'Phone cover'], 450, 0.06],
];

/** Sixty-three invented days, replayed through the real rules so XP, bosses and streaks are genuine results. */
export function demoState(today, currency) {
  const rand = random(20), start = addDays(today, 1 - DAYS), all = [1, 2, 3, 4, 5, 6, 7];
  const quest = (id, name, type, days, target = 10, reminder = null, unit = '') => ({ id, name, type, target, reminder, unit, archived: false, resumeDays: null, schedule: [{ from: start, days }] });
  let s = {
    ...emptyState(start, currency), demo: true,
    settings: { ...emptyState(today, currency).settings, budget: 900_000 },
    profile: { age: 21, height: 172, weight: 68, goal: 'muscle', experience: 'intermediate', injuries: ['knee'], place: 'home', equipment: ['chair', 'bench', 'dumbbells', 'band'], daysPerWeek: 3, history: 'regular', sessionMinutes: 45, caution: false },
    quests: [quest('demo-read', 'Read a book', 'reading', all, 20, '20:30'), quest('demo-meditate', 'Meditate', 'meditation', all, 10, '07:30'), quest('demo-train', 'Workout', 'workout', [1, 3, 5], 10, '18:00'),
      quest('demo-bed', 'In bed by 11', 'habit', all), quest('demo-sugar', 'No sugary drinks', 'habit', all), quest('demo-plan', 'Plan tomorrow', 'habit', [1, 2, 3, 4, 7]), quest('water', 'Drink water', 'count', all, 8, null, 'glasses')],
  };
  // Weekends are weaker, which gives the habit model a real pattern to find.
  const keeps = { 'demo-read': [0.93, 0.6], 'demo-meditate': [0.88, 0.45], 'demo-train': [0.88, 0.88], 'demo-bed': [0.85, 0.12], 'demo-sugar': [0.92, 0.7], 'demo-plan': [0.92, 0.5], water: [0.8, 0.55] };
  // Minutes after midnight when each habit usually happens.
  const usual = { 'demo-read': 1235, 'demo-meditate': 455, 'demo-train': 1090, 'demo-bed': 1370, 'demo-sugar': 840, 'demo-plan': 1290, water: 1140 }, clock = random(7);
  const timed = (q, day) => { const c = s.completions[q.id]?.[day]; if (c) s = { ...s, completions: { ...s.completions, [q.id]: { ...s.completions[q.id], [day]: { ...c, at: Math.min(1439, Math.round(usual[q.id] + (clock() - 0.5) * 100)) } } } }; };
  s.person = { name: '', focus: 'mind', minutes: 60, style: 'gentle', barrier: 'time', asked: true };
  s.goals = [{ id: 'demo-goal', name: 'Pass the DBMS exam', focus: 'mind', start: addDays(today, -12), due: addDays(today, 24), minutes: 25, closed: null, stages: [['List the topics', -11], ['Study normalisation', -6], ['Practise SQL joins', null], ['Learn transactions', null], ['Solve two old papers', null]].map(([name, ago], i) => ({ id: `demo-s${i}`, name, done: ago === null ? null : addDays(today, ago) })) }];
  s.todos = [['Deep clean my room', 0, null], ['Return the library book', 0, 0], ['Call grandma', 2, null]].map(([text, ahead, done], i) => ({ id: `demo-t${i}`, text, day: addDays(today, ahead), done: done === null ? null : today }));
  s.bills = [{ id: 'demo-bill', name: 'Mobile recharge', category: 'Bills', amount: 30000, day: 3, from: start.slice(0, 7), until: null, skipped: [] }];
  let n = 0;
  const spend = (day, category, note, units, billId = null) => { s = { ...s, expenses: [...s.expenses, { id: `demo-x${n++}`, amount: Math.max(10, Math.round(units / 5) * 5) * 100, category, note, day, createdDay: day, corrected: false, billId }] }; };
  // Seven earlier months hold expenses only. They were "typed in a day late", so they earn nothing and close no days.
  const past = random(5);
  for (let i = 9; i >= 1; i--) {
    const month = addMonths(monthOf(today), -i), mood = 0.75 + past() * 0.5;
    for (let j = 1; j <= Number(monthEnd(month).slice(8)); j++) {
      const day = `${month}-${String(j).padStart(2, '0')}`;
      if (day >= start) break;
      // More is spent just after money arrives, and on weekends.
      const units = 165 * mood * (j <= 10 ? 1.7 : 0.8) * (weekday(day) >= 6 ? 1.5 : 1) * (0.7 + past() * 0.6);
      s.expenses.push({ id: `demo-p${n++}`, amount: Math.max(10, Math.round(units / 5) * 5) * 100, category: past() < 0.7 ? 'Food' : 'Transport', note: past() < 0.5 ? 'Lunch at canteen' : 'Groceries', day, createdDay: addDays(day, 1), corrected: false, billId: null });
    }
  }
  n = 0;
  for (let day = start; day <= today; day = addDays(day, 1)) {
    s = { ...s, seen: { ...s.seen, [day]: true } };
    const weekend = weekday(day) >= 6, isToday = day === today;
    for (const q of s.quests) {
      if (!isDue(q, day) || rand() > keeps[q.id][weekend ? 1 : 0] || (isToday && q.id !== 'demo-sugar')) continue;
      if (q.type === 'count') s = addCount(s, q, day, q.target);
      else if (q.type === 'reading' || q.type === 'meditation') s = addMinutes(s, q, day, q.target);
      else if (q.type === 'habit') s = setCompletion(s, q.id, day, { done: true });
      else {
        const week = Math.floor(n / 14);
        const sets = [['dumbbell_row', 10, 12], ['push_up', 12, 0], ['dumbbell_shoulder_press', 10, 8]].flatMap(([exerciseId, reps, weight]) => [0, 1, 2].map((i) => ({ exerciseId, reps: reps - i, weight: weight ? weight + week : 0 })));
        s = setCompletion({ ...s, workoutLogs: [...s.workoutLogs, { id: `demo-w${day}`, day, title: 'Full body', sets }] }, q.id, day, { done: true });
      }
      timed(q, day);
    }
    if (!isToday && rand() < 0.4) s = { ...s, surprises: { ...s.surprises, [day]: true } };
    if (Number(day.slice(8)) === 3) spend(day, 'Bills', 'Mobile recharge', 300, 'demo-bill');
    for (const [category, notes, usual, chance] of SPENDING) if (rand() < chance * (isToday ? 0.7 : 1)) {
      spend(day, category, notes[Math.floor(rand() * notes.length)], usual * (0.7 + rand() * 0.7) * (weekend && category === 'Food' ? 2 : 1));
    }
    if (day === addDays(today, -4)) spend(day, 'Food', 'Birthday dinner', 1450);
    s = advance({ ...s, budgetChecked: addDays(day, -1) }, day);
  }
  const done = Object.fromEntries([-5, -3, -1].map((n) => [addDays(today, n), true]));
  return { ...s, challenges: [{ id: 'demo-challenge', kind: 'read', name: '', days: 7, from: addDays(today, -5), done, ended: null }] };
}
