import { coach, goalView } from '../domain/goals.js';

/** The next small stage of the goal that needs attention most. */
export function goalAdvice({ state, today, times }) {
  return state.goals.filter((g) => !g.closed).map((g) => ({ g, v: goalView(g, today) })).filter(({ v }) => v.next).map(({ g, v }) => {
    const id = `goal:${g.id}`;
    return { id, kind: 'goal', title: v.next.name, minutes: g.minutes, timed: true, why: `Next stage of “${g.name}”. ${coach(g, today, state.person.style)}`, from: `You finished ${v.done} of ${v.total} stages${v.left !== null && v.left >= 0 ? `, with ${v.left} days left` : ''}.`, basis: 'rule', time: times[id] ?? null, timeFrom: times[id] ? 'you' : null,
      score: 44 + (v.pace === 'behind' ? 10 : 0) + (v.left !== null && v.left <= 7 ? 8 : 0) + (state.person.focus === g.focus ? 12 : 0), action: { label: 'Open', do: 'go', data: { to: 'goals' } } };
  });
}
