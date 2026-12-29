/** Rules for The Daily Code. Reading earns nothing and missing a day costs nothing, on purpose. */
const words = (text) => text.toLowerCase().split(/\s+/).filter(Boolean);
/** Lessons that contain every word of the search, in any of the parts people would remember. */
export function searchLessons(lessons, text) {
  const wanted = words(text);
  return wanted.length ? lessons.filter((l) => { const all = [l.title, l.topic, l.say, l.why, l.example, l.action, ...l.does, ...l.avoid].join(' ').toLowerCase(); return wanted.every((w) => all.includes(w)); }) : lessons;
}
/** The same lesson all day, chosen from those not read before today. After the last one it starts over. */
export function lessonOfDay(lessons, done, day) {
  const open = lessons.filter((l) => !done[l.id] || done[l.id] === day);
  return pick(open.length ? open : lessons, day);
}
const pick = (list, day) => (list.length ? list[Math.floor(Date.parse(`${day}T00:00Z`) / 86_400_000) % list.length] : null);
export const toggleRead = (state, id, day) => { const { [id]: was, ...others } = state.code.done; return { ...state, code: { ...state.code, done: was ? others : { ...others, [id]: day } } }; };
export const toggleFave = (state, id) => ({ ...state, code: { ...state.code, faves: state.code.faves.includes(id) ? state.code.faves.filter((x) => x !== id) : [...state.code.faves, id] } });
