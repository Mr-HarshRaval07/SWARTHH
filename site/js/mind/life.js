import { lifeOf } from '../domain/life.js';

/** Two quiet ideas: a lesson for people who asked for one a day, and a first goal for people who wrote down where they want to go. */
export function lifeAdvice({ state, lesson = null }) {
  const out = [];
  if (lesson && !state.code.done[lesson.id]) out.push({ id: 'lesson', kind: 'lesson', title: `Read: ${lesson.title}`, minutes: lesson.minutes, why: 'A short lesson from The Daily Code. You asked for one a day.', from: 'Your setting, and which lessons you have read.', basis: 'rule', score: 30, time: null, untimed: true, action: { label: 'Read', do: 'go', data: { to: `code/${lesson.id}` } } });
  // What was written stays on its own page. The suggestion only says that something is there.
  if (!state.goals.some((g) => !g.closed) && ['ambition', 'short', 'long', 'skill'].some((kind) => lifeOf(state, kind).length)) out.push({ id: 'life-goal', kind: 'goal', title: 'Turn one of your plans into a goal', minutes: 5, why: 'You wrote in My Life where you want to go, and you have no open goal yet. A goal gives it a first small stage.', from: 'That My Life has a plan and your goals are empty.', basis: 'rule', score: 36, time: null, untimed: true, action: { label: 'Open', do: 'go', data: { to: 'life' } } });
  return out;
}
