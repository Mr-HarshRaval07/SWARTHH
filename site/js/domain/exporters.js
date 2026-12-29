import { addDays } from './dates.js';
import { daysOn, isDue, isTimed } from './quests.js';

const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const escapeText = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
/** Calendar lines may not pass 75 bytes. Splits between characters, never inside one. */
export function fold(line) {
  const encoder = new TextEncoder(), out = [];
  let part = '', size = 0;
  for (const c of line) {
    const n = encoder.encode(c).length;
    if (size + n > 75) { out.push(part); part = ' '; size = 1; }
    part += c; size += n;
  }
  return [...out, part].join('\r\n');
}
/**
 * A repeating calendar event per quest, with an alarm. Times are "floating": 07:30 stays 07:30 wherever the user is.
 * Quests with no reminder time or no scheduled days are skipped.
 */
export function toIcs(quests, today, stamp = new Date()) {
  const events = quests.filter((q) => q.reminder && daysOn(q, today).length).flatMap((q) => {
    let first = today;
    while (!isDue(q, first)) first = addDays(first, 1);
    const minutes = isTimed(q) ? q.target : q.type === 'workout' ? 45 : 10;
    return ['BEGIN:VEVENT', `UID:${q.id}@kept`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${first.replaceAll('-', '')}T${q.reminder.replace(':', '')}00`, `DURATION:PT${minutes}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${daysOn(q, today).map((d) => CODES[d - 1]).join(',')}`, `SUMMARY:${escapeText(q.name)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(q.name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Riseward//Quests//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

const cell = (value) => {
  let s = String(value);
  // Spreadsheets run cells that start like this as formulas. The quote makes them plain text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
/** Oldest first. Starts with a byte-order mark so Excel reads every language correctly. */
export function toCsv(expenses, currency) {
  const rows = [...expenses].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
    .map((e) => [e.day, (e.amount / 100).toFixed(2), currency, e.category, e.note, e.recurring ? 'yes' : 'no']);
  return '\ufeff' + [['Date', 'Amount', 'Currency', 'Category', 'Note', 'Repeats monthly'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
