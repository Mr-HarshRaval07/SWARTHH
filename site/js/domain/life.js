/**
 * My Life is a list of { id, kind, text }. Single answers use their kind as the id, so there is only ever one.
 * It stays in the user's data on this device. No model, log or notification ever reads it.
 */
export const LIFE = {
  about: { group: 'me', name: 'A few words about me', one: true, max: 300 }, work: { group: 'me', name: 'What I do or study', one: true, max: 80 },
  become: { group: 'ahead', name: 'The person I want to become', one: true, max: 300 }, ambition: { group: 'ahead', name: 'My biggest ambition right now', one: true, max: 200 },
  short: { group: 'ahead', name: 'Goals for the next weeks', max: 80, goal: true }, long: { group: 'ahead', name: 'Goals for the next years', max: 80, goal: true }, skill: { group: 'ahead', name: 'Skills I want to learn', max: 80, goal: true }, habit: { group: 'ahead', name: 'Habits I want to build', max: 60, quest: true },
  memory: { group: 'good', name: 'Memories I like', max: 300 }, place: { group: 'good', name: 'Places that calm me', max: 80 }, hobby: { group: 'good', name: 'Hobbies', max: 60 }, relax: { group: 'good', name: 'What relaxes me', max: 80 }, inspire: { group: 'good', name: 'People or things that inspire me', max: 120 },
  reason: { group: 'good', name: 'My reasons to keep going', max: 200 },
};
export const GROUPS = { me: ['About me', 'So this space feels like yours.'], ahead: ['Where I am going', 'You can turn any of these into a goal or a quest.'], good: ['What does me good', 'Shown only when you ask for it. If one stops feeling good, delete it.'] };
export const MOST_PER_KIND = 30;
export const lifeOf = (state, kind) => state.life.filter((x) => x.kind === kind);
export const lifeText = (state, kind) => state.life.find((x) => x.id === kind)?.text ?? '';
/** Adds or changes one entry. Empty text removes it. */
export function putLife(state, { id, kind, text }) {
  const clean = text.trim().slice(0, LIFE[kind].max), key = LIFE[kind].one ? kind : id, rest = state.life.filter((x) => x.id !== key);
  if (!clean) return { ...state, life: rest };
  const item = { id: key, kind, text: clean };
  return { ...state, life: state.life.some((x) => x.id === key) ? state.life.map((x) => (x.id === key ? item : x)) : [...state.life, item] };
}
/** One of the user's own reasons, never the same twice in a row when there are several. */
export function reasonToShow(state, last = null, random = Math.random) {
  const all = lifeOf(state, 'reason'), others = all.length > 1 ? all.filter((x) => x.id !== last) : all;
  return others.length ? others[Math.floor(random() * others.length)] : null;
}
