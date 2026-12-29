import { hasData } from '../storage/schema.js';
import { daysBetween } from './dates.js';

const SNOOZE = 7;
/**
 * How old the last confirmed backup file is. Without one, the first reminder waits a week, and later ones come monthly.
 * level: 'none' (nothing to lose yet), 'ok', 'due' or 'late'. `ask` is false for a week after "Later".
 */
export function backupStatus(state, today) {
  const { last, snoozed } = state.backup, days = Math.max(0, daysBetween(last ?? state.startedDay, today));
  const level = !hasData(state) ? 'none' : days >= (last ? 60 : 30) ? 'late' : days >= (last ? 30 : 7) ? 'due' : 'ok';
  const waiting = snoozed !== null && snoozed <= today && daysBetween(snoozed, today) < SNOOZE;
  return { last, days, level, ask: (level === 'due' || level === 'late') && !waiting };
}
