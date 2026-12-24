/** What a scene gets to draw one frame: 0,0 is the middle, x reaches from -1 to 1, y points down (how far: `REACH`). */
export type Frame = {
  ctx: CanvasRenderingContext2D;
  /** How far the drawing has come, 0 to 1. At 0 it shows the place before we came, never an empty page. */
  done: number;
  /** Seconds since it was finished. */
  after: number;
  /** The breeze at a place in the drawing, well below 1 and more in a gust. 0 without motion. */
  wind: (x: number, phase: number) => number;
};

export type Scene = {
  /**
   * How long it takes. Slow, but never waiting: the next thing begins while the last one settles, and
   * after some six seconds the place has clearly changed. Only fine things, like petals, dew or the
   * lit windows, come after that.
   */
  ms: number;
  /** Nothing in it feels the wind, so it rests once it is finished. */
  isStill?: boolean;
  draw: (frame: Frame) => void;
};

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
/** How far one step of the drawing has come: it starts at `from` and takes `share` of the whole. */
export const step = (done: number, from: number, share: number) => clamp((done - from) / share);
/** As `step`, but it sets off and arrives gently, the way things grow. */
export const grow = (done: number, from: number, share: number) => smooth(step(done, from, share));
