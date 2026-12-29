import { daysBetween } from './dates.js';

/** Starting points the user can rewrite. Four small stages beat one large promise. */
export const STAGE_IDEAS = {
  body: ['Do the smallest version three times', 'Keep it up for two weeks', 'Make it a little harder', 'Do it without needing a plan'],
  mind: ['Collect what you need and make a short list', 'Finish the first quarter', 'Reach halfway and review it', 'Finish, then explain it to someone'],
  money: ['Write down every expense for a week', 'Pick one flexible cost to lower', 'Keep to your plan for a month', 'Decide what the money is for'],
  routine: ['Choose one fixed time for it', 'Do it for seven days', 'Get back to it after a missed day', 'Do it for a month'],
};
export function goalView(goal, today) {
  const total = goal.stages.length, done = goal.stages.filter((s) => s.done).length, share = done / total;
  const next = goal.stages.find((s) => !s.done) ?? null, phase = !next ? 'finished' : done === 0 ? 'start' : share < 0.5 ? 'early' : share < 0.75 ? 'halfway' : 'last';
  const left = goal.due ? daysBetween(today, goal.due) : null, length = goal.due ? Math.max(1, daysBetween(goal.start, goal.due)) : null;
  // Behind only counts once a whole stage's worth of time has passed, so nobody is behind on day one.
  const pace = !next || left === null ? 'open' : left < 0 ? 'past' : share + 1 / total <= (length - left) / length ? 'behind' : 'on';
  return { total, done, share, next, phase, left, pace };
}
/** Fixed coaching sentences for each phase. They follow the goal's own numbers and don't pretend to know more. */
const DIRECT = {
  start: (g) => `Begin now. ${Math.min(10, g.minutes)} minutes on the first stage.`, early: () => 'Next stage, same time tomorrow. Put it in your day now.',
  halfway: () => 'Halfway. Plan the next stage and nothing else.', last: () => 'Last stretch. Pick the day you finish.',
};
export function coach(goal, today, style = 'gentle') {
  const v = goalView(goal, today);
  if (v.phase === 'finished') return 'You finished every stage. Take a moment to enjoy that before you choose the next thing.';
  if (v.pace === 'past') return 'The date has passed, and that is fine. Pick a new date, or make the next stage smaller.';
  if (v.pace === 'behind') return `You're a bit behind the date you chose. Try ${Math.max(5, Math.round(goal.minutes / 2))} minutes on the next stage today, or move the date.`;
  if (style === 'direct') return DIRECT[v.phase](goal);
  return {
    start: `Starting is the hardest part. Spend ${Math.min(10, goal.minutes)} minutes on the first stage and stop there if you like.`,
    early: 'You have begun, so keep the steps small. The same time every day makes it easier.',
    halfway: 'You are about halfway, where many people lose interest. Look at what you have done, then plan only the next stage.',
    last: 'The end is close. Decide now when you will do the last stage, and what finished looks like.',
  }[v.phase];
}
