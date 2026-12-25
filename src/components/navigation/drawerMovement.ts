import { clamp } from '@/components/gallery/geometry';
import { media } from '@/design-system';
import { isRestoringPage } from '@/utils/pageReturn';

/** How firmly the menu is drawn to its place (per second): most of the way in a sixth of a second, then softly. */
const PULL = 22;
const FRAME_MS = 1000 / 60;
/** Share of the drawer's width that nobody can see any more. */
const NEARLY_THERE = 0.002;

/**
 * Where the drawer is, frame by frame, from the moment it is let go: a spring that never swings
 * past its place. It sets off at the speed the finger had (`velocity`, drawer widths per second),
 * so there is no seam between being pulled and moving by itself.
 */
export const settlePath = (from: number, to: number, velocity = 0) => {
  const distance = from - to;
  // Any faster towards its place and it would shoot past it.
  const limit = PULL * Math.abs(distance);
  const speed = distance > 0 ? Math.max(velocity, -limit) : Math.min(velocity, limit);
  const at = (ms: number) => {
    const t = ms / 1000;
    return clamp(to + (distance + (speed + PULL * distance) * t) * Math.exp(-PULL * t), 0, 1);
  };

  let frames = 1;
  while (Math.abs(at(frames * FRAME_MS) - to) > NEARLY_THERE) frames += 1;
  const places = Array.from({ length: frames + 1 }, (_, frame) => (frame < frames ? at(frame * FRAME_MS) : to));

  return { at, places, duration: frames * FRAME_MS };
};

type Parts = { panel: HTMLElement; backdrop: HTMLElement };
type Flight = { at: (ms: number) => number; animations: readonly [Animation, Animation] };

const slide = (shown: number) => `translateX(${(shown - 1) * 100}%)`;

/** Nothing glides here: it is simply in its new place. */
export const staysStill = (element: HTMLElement) =>
  typeof element.animate !== 'function' ||
  isRestoringPage() ||
  !!window.matchMedia?.(media.query.reducedMotion).matches;

/**
 * Moves the phone menu, under a finger or by itself, and always knows where it is: 0 is tucked
 * away, 1 is open. Only transform and opacity change, as animations the browser runs on its own,
 * so a busy page doesn't make the menu stutter.
 */
export const createDrawerMovement = (onTuckedAway: () => void) => {
  let parts: Parts | null = null;
  let shown = 0;
  let target: 0 | 1 = 0;
  let flight: Flight | null = null;

  const place = (next: number) => {
    shown = next;
    if (!parts) return;
    parts.panel.style.transform = slide(shown);
    parts.backdrop.style.opacity = String(shown);
  };

  /** Stops it where it is, to be held or sent somewhere else. Returns whether it was moving. */
  const hold = () => {
    if (!flight) return false;
    const { at, animations } = flight;
    flight = null;
    place(at(Number(animations[0].currentTime ?? 0)));
    animations.forEach((animation) => animation.cancel());
    return true;
  };

  const rest = () => {
    if (target === 0) onTuckedAway();
  };

  const settle = (to: 0 | 1, velocity = 0) => {
    hold();
    target = to;
    const from = shown;
    place(to);
    if (!parts || from === to || staysStill(parts.panel)) return rest();

    const { at, places, duration } = settlePath(from, to, velocity);
    // Backwards: an animation may begin a frame late, and it would be seen at its end already.
    const timing = { duration, fill: 'backwards' } as const;
    const animations = [
      parts.panel.animate({ transform: places.map(slide) }, timing),
      parts.backdrop.animate({ opacity: places }, timing),
    ] as const;
    const current = { at, animations };
    flight = current;
    animations[0].onfinish = () => {
      if (flight !== current) return;
      flight = null;
      rest();
    };
  };

  return {
    /** The drawer has come onto the page, tucked away. Returns a way to take it off again. */
    attach: (panel: HTMLElement, backdrop: HTMLElement) => {
      parts = { panel, backdrop };
      place(shown);
      return () => {
        hold();
        parts = null;
        shown = 0;
        target = 0;
      };
    },
    /** Follows the finger by this much. */
    moveBy: (step: number) => {
      hold();
      place(clamp(shown + step, 0, 1));
    },
    hold,
    /** Lets it go to its place, at the speed it had (drawer widths per second). */
    settle,
    shown: () => shown,
    /** Where it is, or is on its way to. */
    target: () => target,
    /** On the page, even if only a part of it. */
    isOut: () => parts !== null,
    panel: () => parts?.panel ?? null,
  };
};

export type DrawerMovement = ReturnType<typeof createDrawerMovement>;
