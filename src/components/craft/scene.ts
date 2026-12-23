import type { Brush } from '@/components/planting/brush';

/** What a scene gets to draw one frame: 0,0 is the middle, x reaches from -1 to 1, y points down (how far: `REACH`). */
export type Frame = Brush & {
  ctx: CanvasRenderingContext2D;
  /** How far the work has come, 0 to 1. */
  done: number;
  /** The breeze at a place in the drawing, well below 1 and more in a gust. 0 without motion. */
  wind: (x: number, phase: number) => number;
};

export type Scene = {
  /** How long the work takes. Slow: nobody should have to watch it. */
  ms: number;
  /** The land it stands on. It fades out on all sides into the page. */
  ground?: (frame: Frame) => void;
  /** The ground is whole down to `from` and gone at `to`. */
  fade?: { from: number; to: number };
  work: (frame: Frame) => void;
};

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
/** How far one step of the work has come: it starts at `from` and takes `share` of the whole. */
export const step = (done: number, from: number, share: number) => clamp((done - from) / share);
