import { wantsStill } from '@/design-system';

import { isIos } from './isIos';
import { isRestoringPage } from './pageChange/pageReturn';

/** What everything shares that follows a finger and then goes the rest of the way by itself: the top bar, the menu, the photo viewer, the filter. */

export type Point = { x: number; y: number };
/** Where a pointer was at a moment (ms). */
export type Sample = Point & { t: number };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** How far from the left edge of an iPhone a swipe is the browser's own "back". */
const IOS_EDGE_PX = 28;

/**
 * Whether a finger that came down here and goes to the right is going back a page. Safari gives a page
 * the beginning of that swipe as well, so whatever follows a finger has to leave it alone by itself.
 */
export const isBackSwipe = (startX: number) => startX < IOS_EDGE_PX && isIos();

/** Only the last moments of a drag decide whether it was a flick. */
export const VELOCITY_WINDOW_MS = 100;

/**
 * Speed (px per ms) at which a finger let go at time `now`. Movement older than the window
 * doesn't count: dragging, resting and then lifting is not a flick.
 */
export const releaseVelocity = (samples: Sample[], now: number): Point => {
  const recent = samples.filter((sample) => now - sample.t <= VELOCITY_WINDOW_MS);
  const first = recent[0];
  const last = recent.at(-1);
  if (!first || !last || last.t <= first.t) return { x: 0, y: 0 };
  const dt = last.t - first.t;
  return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
};

/** How firmly a thing is drawn to its place (per second): most of the way in a sixth of a second, then softly. */
const PULL = 22;
const FRAME_MS = 1000 / 60;
/** Share of the way that nobody can see any more. */
const NEARLY_THERE = 0.002;

/**
 * Where a thing on its way between 0 and 1 is, frame by frame, from the moment it is let go: a spring
 * that never swings past its place. It sets off at the speed the finger had (`velocity`, whole ways
 * per second), so there is no seam between being pulled and moving by itself. `pull`: how firmly it is
 * drawn there, softer for something that goes the whole way without a finger.
 */
export const settlePath = (from: number, to: number, velocity = 0, pull = PULL) => {
  const distance = from - to;
  // Any faster towards its place and it would shoot past it.
  const limit = pull * Math.abs(distance);
  const speed = distance > 0 ? Math.max(velocity, -limit) : Math.min(velocity, limit);
  const at = (ms: number) => {
    const t = ms / 1000;
    return clamp(to + (distance + (speed + pull * distance) * t) * Math.exp(-pull * t), 0, 1);
  };

  let frames = 1;
  while (Math.abs(at(frames * FRAME_MS) - to) > NEARLY_THERE) frames += 1;
  const places = Array.from({ length: frames + 1 }, (_, frame) => (frame < frames ? at(frame * FRAME_MS) : to));

  return { at, places, duration: frames * FRAME_MS };
};

/** Nothing glides here: it is simply in its new place. */
export const staysStill = (element: HTMLElement) =>
  typeof element.animate !== 'function' || isRestoringPage() || wantsStill();
