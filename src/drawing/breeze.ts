/**
 * The one wind on the site. The visitor makes it: scrolling and opening a page send a gust through
 * whatever is drawn on the screen (the meadow, the branch, the air of the evening sky). All of it
 * reads the wind from here, so it moves together, the way a real garden does.
 */
type Gust = { at: number; strength: number };

/** Until a gust is at its strongest. It rises quickly and dies down slowly. */
const RISE_MS = 520;
const OVER_MS = 6000;
/** How fast it crosses the screen, in px per ms: the plants bow one after another. */
const SPEED = 1.3;

let gusts: Gust[] = [];
const listeners = new Set<(strength: number) => void>();

/** Sends a gust: 1 is a strong one to the right, -1 to the left. */
export const blow = (strength: number, now = performance.now()) => {
  gusts = [...gusts.filter(({ at }) => now - at < OVER_MS), { at: now, strength }];
  for (const listener of listeners) listener(strength);
};

/** The wind the visitor made, from -1 to 1, at `x` on something `width` wide. */
export const breezeAt = (now: number, x = 0, width = 0) => {
  let sum = 0;
  for (const { at, strength } of gusts) {
    // It comes in from the left, or from the right when it blows to the left.
    const since = (now - at - (strength > 0 ? x : width - x) / SPEED) / RISE_MS;
    if (since > 0) sum += strength * since * Math.exp(1 - since);
  }
  return Math.max(-1, Math.min(1, sum));
};

/** Tells about every gust. Returns what stops it. */
export const onBlow = (listener: (strength: number) => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
