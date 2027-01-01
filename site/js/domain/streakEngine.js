import { addDays, weekStart } from './dates.js';
import { createdDay, isDone, isDue, isPaused } from './quests.js';

/**
 * Replays every scheduled day and hands out one shield per week, resetting Monday 00:00 local time.
 * The shield is shared by all quests. It goes to the first miss of the week; if several quests
 * were missed that day, the longest streak is saved. A shielded day keeps a streak but does not add to it.
 * On a break nothing can be missed, so it needs no shield. Quests done anyway still add to their streak.
 */
export function streaks(state, today) {
  const result = Object.fromEntries(state.quests.map((q) => [q.id, { current: 0, best: 0 }]));
  const shields = {};
  if (!state.quests.length) return { quests: result, shields, shieldReady: true };
  const hit = (q) => { const r = result[q.id]; r.current++; r.best = Math.max(r.best, r.current); };
  const first = state.quests.map(createdDay).sort()[0];
  for (let day = first; day < today; day = addDays(day, 1)) {
    const missed = [], paused = isPaused(state, day);
    for (const q of state.quests) if (isDue(q, day)) { if (isDone(state, q.id, day)) hit(q); else if (!paused) missed.push(q); }
    if (!missed.length) continue;
    const week = weekStart(day);
    let saved = null;
    if (!shields[week]) {
      for (const q of missed) if (result[q.id].current > (saved ? result[saved.id].current : 0)) saved = q;
      if (saved) shields[week] = { questId: saved.id, day };
    }
    for (const q of missed) if (q !== saved) result[q.id].current = 0;
  }
  // Today counts once done. Until then it is still open, so it is not a miss.
  for (const q of state.quests) if (isDue(q, today) && isDone(state, q.id, today)) hit(q);
  return { quests: result, shields, shieldReady: !shields[weekStart(today)] };
}
