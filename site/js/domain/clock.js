/**
 * The one timer of SWARTHH. Quests, workouts, rests, runs, meditation and guided exercises all use it.
 * A clock is { startedAt, elapsed }: when it was last started, or null while paused, and the milliseconds before that.
 * It stores moments, never ticks, so a locked phone, a sleeping tab or a reload can't make it wrong.
 */
export const newClock = (now) => ({ startedAt: now, elapsed: 0 });
export const elapsed = (clock, now) => clock.elapsed + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
export const pause = (clock, now) => ({ ...clock, elapsed: elapsed(clock, now), startedAt: null });
export const resume = (clock, now) => ({ ...clock, startedAt: clock.startedAt ?? now });
export const isRunning = (clock) => clock.startedAt !== null;
/** When a running clock reaches `ms`. Null while paused. */
export const endsAt = (clock, ms) => (clock.startedAt === null ? null : clock.startedAt + ms - clock.elapsed);

export const lengthOf = (steps) => steps.reduce((t, s) => t + s.ms, 0);
/** Where a clock is in a list of { name, ms } steps: { index, step, left, over, done }. `over` is the time since the end. */
export function position(steps, ms) {
  let before = 0;
  for (let index = 0; index < steps.length; index++) {
    if (ms < before + steps[index].ms) return { index, step: steps[index], left: before + steps[index].ms - ms, over: 0, done: false };
    before += steps[index].ms;
  }
  return { index: steps.length, step: null, left: 0, over: ms - before, done: steps.length > 0 };
}
