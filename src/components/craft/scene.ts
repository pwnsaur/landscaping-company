import type { Brush } from '@/components/planting/brush';

/** What a scene gets to draw one frame. The window is a circle of radius 1 around 0,0; y points down. */
export type Frame = Brush & {
  ctx: CanvasRenderingContext2D;
  /** How far the work has come, 0 to 1. */
  done: number;
  /** Seconds since the drawing started. */
  seconds: number;
  /** The breeze at a place in the window, about -1 to 1 and more in a gust. 0 without motion. */
  wind: (x: number, phase: number) => number;
};

export type Scene = {
  /** How long the work takes. */
  ms: number;
  /** Inside the round window. */
  inside: (frame: Frame) => void;
  /** In front of it: may reach over the edge. */
  over?: (frame: Frame) => void;
  /** Work on a table, not outdoors: no sky and no hills. */
  isIndoors?: boolean;
};

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;
export const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
/** How far one step of the work has come: it starts at `from` and takes `share` of the whole. */
export const step = (done: number, from: number, share: number) => clamp((done - from) / share);
