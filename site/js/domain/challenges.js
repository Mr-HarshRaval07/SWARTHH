import { CHALLENGES } from '../data/challenges.js';

/**
 * A challenge is a number of days at the user's own pace: { id, kind, name, days, from, done, ended }.
 * `done` has the ticked days and `ended` the day it was stopped early, or null. A missed day changes nothing.
 * A tick earns what a habit earns, inside the same daily limit. An invitation is only a link, so friends never see each other's progress.
 */
export const LENGTHS = [3, 7, 14, 30], OWN = 'own', NAME_MAX = 40, MOST_ACTIVE = 5, MOST_CHALLENGES = 2000;
/** Invisible signs go, except the two that emoji and Indian scripts need, and a cut never leaves half an emoji. */
const INVISIBLE = /(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}]/gu;
export function cleanName(text) {
  let name = '';
  for (const sign of text.replace(/\s+/g, ' ').replace(INVISIBLE, '').trim()) { if (name.length + sign.length > NAME_MAX) break; name += sign; }
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(name) ? name.trim() : '';
}
export const isKind = (kind) => kind === OWN || Object.hasOwn(CHALLENGES, kind);
export const nameOf = (c) => (c.kind === OWN ? c.name : CHALLENGES[c.kind].name);
export const daysDone = (c) => Object.keys(c.done).length;
export const isFinished = (c) => daysDone(c) >= c.days;
export const isActive = (c) => !c.ended && !isFinished(c);
/** What can be ticked today. One that was finished today stays until tomorrow, so the last tick can be taken back. */
export const openToday = (state, today) => state.challenges.filter((c) => !c.ended && (!isFinished(c) || c.done[today]));
export const earlier = (state, today) => state.challenges.filter((c) => c.ended || (isFinished(c) && !c.done[today])).toReversed();
/** Today's idea. It changes after a day is done, and stays the same while today is being ticked. */
export function ideaFor(c, today) {
  const ideas = CHALLENGES[c.kind]?.ideas, before = Object.keys(c.done).filter((d) => d !== today).length;
  return ideas ? ideas[before % ideas.length] : '';
}
/** Why it can't start, or null. */
export function problemWith(state, { kind, name, days }) {
  if (!isKind(kind) || !LENGTHS.includes(days)) return 'Choose a challenge and a number of days.';
  if (kind === OWN && !cleanName(name)) return 'Write what you want to do each day.';
  if (state.challenges.filter(isActive).length >= MOST_ACTIVE) return `You already have ${MOST_ACTIVE} challenges. Finish or stop one first.`;
  if (state.challenges.length >= MOST_CHALLENGES) return 'The list is full. Remove some earlier challenges first.';
  return state.challenges.some((c) => isActive(c) && c.kind === kind && (kind !== OWN || c.name === cleanName(name))) ? 'You are already doing this one.' : null;
}
export const startChallenge = (state, { id, kind, name = '', days }, today) => ({ ...state, challenges: [...state.challenges, { id, kind, name: kind === OWN ? cleanName(name) : '', days, from: today, done: {}, ended: null }] });
const change = (state, id, fix) => ({ ...state, challenges: state.challenges.map((c) => (c.id === id ? fix(c) : c)) });
export const tickChallenge = (state, id, today) => change(state, id, (c) => { const { [today]: was, ...others } = c.done; return { ...c, done: was ? others : { ...others, [today]: true } }; });
/** Stopping keeps the days that were done. One without any is simply gone. */
export const stopChallenge = (state, id, today) => (daysDone(state.challenges.find((c) => c.id === id)) ? change(state, id, (c) => ({ ...c, ended: today })) : dropChallenge(state, id));
export const dropChallenge = (state, id) => ({ ...state, challenges: state.challenges.filter((c) => c.id !== id) });
export const ticksOn = (state, day) => (state.challenges ?? []).filter((c) => c.done[day]).length;

// ---- Invitations ----
/** Some apps end a link at these signs, so they are written as codes. */
const safe = (text) => encodeURIComponent(text).replace(/[!'()*.~_-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** The part after "#" never leaves the browser, so no server learns which challenge someone opened. */
export const linkFor = (c, site) => `${site}#challenges/${c.kind}-${c.days}${c.kind === OWN ? `-${safe(c.name)}` : ''}`;
/** Reads the end of such a link. Anything unexpected gives null. */
export function readInvite(text = '') {
  const [, kind, days, name] = /^([a-z]+)-(\d{1,2})(?:-(.+))?$/.exec(text) ?? [];
  if (!kind || !isKind(kind) || !LENGTHS.includes(Number(days)) || (kind === OWN) !== !!name) return null;
  if (kind !== OWN) return { kind, name: '', days: Number(days) };
  try { const own = cleanName(decodeURIComponent(name)); return own ? { kind, name: own, days: Number(days) } : null; } catch { return null; }
}
export const messageFor = (c) => (c.kind === OWN ? `I'm doing a ${c.days}-day challenge: ${c.name}. Want to do it with me?` : `I'm doing a ${c.days}-day ${CHALLENGES[c.kind].topic} challenge: ${nameOf(c).toLowerCase()}, at your own pace. Want to do it with me?`);
