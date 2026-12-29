/** All RESET games share 30 minutes a day. Exercises, writing and help never count and never close. */
export const DAILY_PLAY = 30 * 60_000;
export const playedOn = (state, today) => (state.reset.played?.day === today ? state.reset.played.ms : 0);
export const playLeft = (state, today) => Math.max(0, DAILY_PLAY - playedOn(state, today));
/** Only the total for today is kept. Which game it was is not recorded. */
export const addPlay = (state, today, ms) => ({ ...state, reset: { ...state.reset, played: { day: today, ms: Math.min(DAILY_PLAY, Math.round(playedOn(state, today) + Math.max(0, ms))) } } });
