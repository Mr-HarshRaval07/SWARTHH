// Calendar days are local "YYYY-MM-DD" strings. UTC is never used, so a day always means the user's own day.
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon, so adding days is safe when clocks change. */
export const toDate = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12); };
/** The same few thousand days are looked up again and again when years of history are replayed, so answers are remembered. */
function remember(fn) { const known = new Map(); return (key) => { let v = known.get(key); if (v === undefined) { v = fn(key); if (known.size > 20_000) known.clear(); known.set(key, v); } return v; }; }
const shift = (day, n) => { const d = toDate(day); d.setDate(d.getDate() + n); return dayKey(d); };
const nextDay = remember((day) => shift(day, 1));
export const addDays = (day, n) => (n === 1 ? nextDay(day) : shift(day, n));
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86_400_000);
/** 1 = Monday ... 7 = Sunday. */
export const weekday = remember((day) => toDate(day).getDay() || 7);
export const weekStart = remember((day) => addDays(day, 1 - weekday(day)));
export const weekDays = (monday) => [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(monday, n));
export const monthOf = (day) => day.slice(0, 7);
export const addMonths = (month, n) => { const [y, m] = month.split('-').map(Number); return monthOf(dayKey(new Date(y, m - 1 + n, 1, 12))); };
export const monthEnd = (month) => addDays(`${addMonths(month, 1)}-01`, -1);
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && dayKey(toDate(s)) === s;
export const isMonth = (s) => typeof s === 'string' && isDay(`${s}-01`);
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
