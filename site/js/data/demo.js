import { addDays, weekday } from '../domain/dates.js';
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
    settings: { currency, theme: 'system', budget: 900_000, chime: false },
    profile: { age: 21, height: 172, weight: 68, goal: 'muscle', experience: 'intermediate', injuries: ['knee'], place: 'home', equipment: ['chair', 'bench', 'dumbbells', 'band'], daysPerWeek: 3 },
    quests: [quest('demo-read', 'Read a book', 'reading', all, 20, '20:30'), quest('demo-meditate', 'Meditate', 'meditation', all, 10, '07:30'), quest('demo-train', 'Workout', 'workout', [1, 3, 5], 10, '18:00'),
      quest('demo-bed', 'In bed by 11', 'habit', all), quest('demo-sugar', 'No sugary drinks', 'habit', all), quest('demo-plan', 'Plan tomorrow', 'habit', [1, 2, 3, 4, 7]), quest('water', 'Drink water', 'count', all, 8, null, 'glasses')],
  };
  // Weekends are weaker, which gives the habit model a real pattern to find.
  const keeps = { 'demo-read': [0.93, 0.6], 'demo-meditate': [0.88, 0.45], 'demo-train': [0.88, 0.88], 'demo-bed': [0.85, 0.12], 'demo-sugar': [0.92, 0.7], 'demo-plan': [0.92, 0.5], water: [0.8, 0.55] };
  s.bills = [{ id: 'demo-bill', name: 'Mobile recharge', category: 'Bills', amount: 30000, day: 3, from: start.slice(0, 7), until: null, skipped: [] }];
  let n = 0;
  const spend = (day, category, note, units, billId = null) => { s = { ...s, expenses: [...s.expenses, { id: `demo-x${n++}`, amount: Math.max(10, Math.round(units / 5) * 5) * 100, category, note, day, createdDay: day, corrected: false, billId }] }; };
  for (let day = start; day <= today; day = addDays(day, 1)) {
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
    }
    if (!isToday && rand() < 0.4) s = { ...s, surprises: { ...s.surprises, [day]: true } };
    if (Number(day.slice(8)) === 3) spend(day, 'Bills', 'Mobile recharge', 300, 'demo-bill');
    for (const [category, notes, usual, chance] of SPENDING) if (rand() < chance * (isToday ? 0.7 : 1)) {
      spend(day, category, notes[Math.floor(rand() * notes.length)], usual * (0.7 + rand() * 0.7) * (weekend && category === 'Food' ? 2 : 1));
    }
    if (day === addDays(today, -4)) spend(day, 'Food', 'Birthday dinner', 1450);
    s = advance({ ...s, budgetChecked: addDays(day, -1) }, day);
  }
  return s;
}
