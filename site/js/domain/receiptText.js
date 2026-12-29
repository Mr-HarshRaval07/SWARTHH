import { readAmount } from './budgetEngine.js';
import { isDay } from './dates.js';

/** Best evidence first. The amount paid beats a plain "total", and a subtotal is never used. */
const TOTALS = [/\b(grand\s*total|(net\s*)?amount\s*(payable|due|paid)|total\s*(due|payable|paid|to pay|amount)|net\s*(amount|payable|total)|to\s*pay|paid\s*(₹|rs))/i, /\btotal\b/i];
const NOT_TOTAL = /\b(sub\s*-?total|total\s*(qty|quantity|items?|savings?|discount|tax|gst|vat|pieces)|(qty|quantity|items?|savings?|discount|tax|gst|vat)\s*total)\b/i;
const TAX = /\b([cis]gst|gst|vat|(sales|service)\s*tax|tax)\b/i, NOT_TAX = /\b(gstin|tin|invoice|no\.?|number|reg|incl|taxable)\b/i;
const PAID = [[/\bupi\b|\bgpay\b|google pay|phonepe|paytm/i, 'UPI'], [/\b(visa|mastercard|rupay|amex|credit|debit|card)\b/i, 'Card'], [/\bcash\b/i, 'Cash']];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const AMOUNT = /(?:₹|rs\.?|inr|[$€£])?\s*(\d[\d.,]*\d|\d)(?!\s*%|[\d/:-])/gi;
/** Things on a total line that are numbers but not money: percentages, times, dates and how many items there were. */
const NOISE = /\d+(?:\.\d+)?\s*%|\b\d{1,2}:\d\d(?::\d\d)?|\b\d{1,4}[-/.]\d{1,2}[-/.]\d{2,4}\b|\b\d+\s*(?:items?|pcs|pieces|nos?|qty)\b|\b(?:items?|qty)\s*:?\s*\d+\b/gi;
/** Amounts written like money, with a currency sign or two decimals, count more than bare numbers. */
function amounts(line) {
  const all = [...line.replace(/(\d)\s*\/-+/g, '$1 ').replace(NOISE, ' ').matchAll(AMOUNT)], money = all.filter((m) => /₹|rs|inr|[$€£]/i.test(m[0]) || /[.,]\d\d$/.test(m[1]));
  return (money.length ? money : all).map((m) => m[1]);
}

function dates(text, monthFirst) {
  const out = [], add = (y, m, d, unsure = false) => { const year = Number(y) < 100 ? 2000 + Number(y) : Number(y), day = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (isDay(day)) out.push({ day, unsure }); };
  for (const m of text.matchAll(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) add(m[1], m[2], m[3]);
  for (const m of text.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d|\d\d)\b(?![-/.]\d)/g)) {
    const [a, b] = [Number(m[1]), Number(m[2])], first = b > 12 || (a <= 12 && monthFirst);
    add(m[3], first ? a : b, first ? b : a, a <= 12 && b <= 12 && a !== b);
  }
  for (const m of text.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?[\s-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s,-]*(20\d\d|\d\d)\b/gi)) add(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]);
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/gi)) add(m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2]);
  return out;
}
/**
 * Reads text copied from a receipt, on this device. Everything it finds is a suggestion for the form, and what it can't see stays null.
 * The largest number is never taken as the total, because it may be cash handed over, a phone number or a bill number.
 */
export function readReceipt(text, { today, locale = 'en-IN', monthFirst = false }) {
  const lines = text.slice(0, 5000).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const read = (t) => readAmount(t, locale), numberAt = (i) => { const own = amounts(lines[i]); if (own.length) return own.at(-1); const next = lines[i + 1] ?? ''; return /^\W*(rs\.?|inr)?\s*[\d.,]+(\s*\/-)?$/i.test(next) && !/\d{7}/.test(next) ? amounts(next)[0] ?? null : null; };
  let total = null, unclear = false;
  for (const pattern of TOTALS) {
    const found = lines.map((l, i) => (pattern.test(l) && !NOT_TOTAL.test(l) ? numberAt(i) : null)).filter(Boolean).map(read);
    const sure = found.filter((f) => f.minor);
    if (sure.length) { total = Math.max(...sure.map((f) => f.minor)); break; }
    if (found.some((f) => f.unclear)) { unclear = true; break; }
  }
  const taxes = lines.filter((l) => TAX.test(l) && !NOT_TAX.test(l) && !/\btotal\b/i.test(l)).map((l) => read(amounts(l).at(-1) ?? '').minor).filter((n) => n && (!total || n < total));
  const when = dates(text.slice(0, 5000), monthFirst), past = when.filter((d) => d.day <= today), date = past[0] ?? null;
  const shop = lines.slice(0, 6).find((l) => /\p{L}{3}/u.test(l) && !/\d{4,}|receipt|invoice|\bbill\b|\bdate\b|\btel\b|phone|welcome|thank|gst|tax|www|@|\btotal\b/i.test(l)) ?? null;
  const items = lines.map((l) => l.match(/^(?=.*\p{L}{2})(.{2,60}?)[\s.:x]*?(?:₹|rs\.?|[$€£])?\s*(\d[\d,]*[.,]\d\d)$/iu)).filter((m) => m && !/total|tax|gst|vat|cash|change|card|round|discount|paid|payable|due|balance|upi/i.test(m[1])).map((m) => ({ name: m[1].trim(), amount: read(m[2]).minor })).filter((x) => x.amount).slice(0, 20);
  return { shop: shop?.slice(0, 60) ?? null, total, unclear, day: date?.day ?? null, unsureDate: !!date?.unsure, future: !date && when.length > 0, tax: taxes.length ? taxes.reduce((a, b) => a + b, 0) : null, paid: PAID.find(([p]) => p.test(text))?.[1] ?? null, items };
}
