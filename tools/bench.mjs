// Measures real taps in a real browser: node tools/bench.mjs [site folder] [slow-down factor]
import { launch } from '../tests/browser/driver.mjs';
import { SITE, serve } from './serve.mjs';
import { addDays, dayKey } from '../site/js/domain/dates.js';

const root = process.argv[2] ?? SITE, slower = Number(process.argv[3] ?? 1), sizes = (process.argv[4] ?? '180,365,1095').split(',').map(Number);
const today = dayKey(new Date()), ALL = [1, 2, 3, 4, 5, 6, 7];
/** Ten habits, three expenses a day, saved in the version 2 format so older builds can open it too. */
function history(days) {
  let r = 7; const random = () => (r = (r * 16807) % 2147483647) / 2147483647, start = addDays(today, -days);
  const quests = Array.from({ length: 10 }, (_, i) => ({ id: `h${i}`, name: `Habit ${i}`, type: 'habit', target: 10, archived: false, reminder: null, unit: '', schedule: [{ from: start, days: ALL }] }));
  const completions = Object.fromEntries(quests.map((q) => [q.id, {}])), expenses = [], ledger = [], budgetDays = {}, notes = [['lunch canteen', 'Food'], ['bus ticket', 'Transport'], ['groceries shop', 'Food'], ['movie night', 'Fun']];
  for (let day = start; day < today; day = addDays(day, 1)) {
    for (const q of quests) if (random() < 0.7) completions[q.id][day] = { done: true };
    for (let i = 0; i < 3; i++) { const [note, category] = notes[Math.floor(random() * 4)]; expenses.push({ id: `x${expenses.length}`, amount: 1000 + Math.floor(random() * 50000), day, createdDay: day, note, category, corrected: false, recurring: false }); }
    for (const source of ['habit', 'budget']) ledger.push({ id: `${source}:${day}:0`, day, source, ref: day, xp: 10 });
    budgetDays[day] = { allowance: 1000, spent: 10, kept: true };
  }
  return JSON.stringify({ version: 2, demo: false, startedDay: start, settings: { currency: 'INR', theme: 'light', budget: 3000000, chime: false }, profile: null, quests, completions, surprises: {}, timer: null, workout: null, workoutLogs: [], expenses, noSpend: {}, budgetDays, ledger, bosses: {} });
}
const [browser, server] = await Promise.all([launch(), serve(root, 0)]);
for (const days of sizes) {
  const user = await browser.user(), text = history(days), page = await user.open(null, { before: `if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('kept', ${JSON.stringify(text)}); }` });
  if (slower > 1) await page.call('Emulation.setCPUThrottlingRate', { rate: slower });
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.call('Page.navigate', { url });
  for (let i = 0; i < 600; i++) { if (await page.run(() => !!document.querySelector('[data-do=tick]')).catch(() => false)) break; await new Promise((r) => setTimeout(r, 200)); }
  const taps = await page.run(async (n) => { const out = []; for (let i = 0; i < n; i++) { const t = performance.now(); document.querySelector(`[data-do=tick][data-id=h${i}]`).click(); out.push(performance.now() - t); await new Promise((r) => setTimeout(r, 50)); } return out; }, days > 400 && process.argv[5] === 'quick' ? 1 : 5);
  const tabs = await page.run(async () => { const out = {}; for (const name of ['money', 'quests']) { const t = performance.now(); location.hash = name; await new Promise((r) => addEventListener('hashchange', r, { once: true })); out[name] = Math.round(performance.now() - t); } return out; });
  console.log(JSON.stringify({ days, slower, tapMs: taps.map((t) => Math.round(t)), worstTapMs: Math.round(Math.max(...taps)), openTabMs: tabs, savedKB: Math.round(text.length / 1024) }));
  await user.close();
}
await browser.close(); server.closeAllConnections(); server.close();
