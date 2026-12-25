/**
 * How a drawing gets from one thing to the next. Everything here takes and gives a share, 0 to 1,
 * and stays inside it: what has not begun is at 0, what is over is at 1.
 */
export const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Sets off and arrives gently, the way things grow. */
export const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

/** Sets off at once and settles. */
export const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;

/** How far `at` is through the part between `from` and `to`. */
export const during = (at: number, from: number, to: number) => clamp((at - from) / (to - from));

/** The number a share of the way from one to the other. */
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** A whole turn, in radians. */
export const TAU = Math.PI * 2;
