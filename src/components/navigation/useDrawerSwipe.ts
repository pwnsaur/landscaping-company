import { useEffect, useRef } from 'react';

import { type Point, releaseVelocity, type Sample } from '@/components/gallery/geometry';

import type { DrawerMovement } from './drawerMovement';

type DrawerSwipeOptions = {
  /** Off on wide screens, where the menu is in the header. */
  isEnabled: boolean;
  movement: DrawerMovement;
  /** Must put the drawer on the page before it returns. */
  onDragStart: () => void;
  /** Let go, at this speed (drawer widths per second): has to send it to its place. */
  onDragEnd: (open: boolean, velocity: number) => void;
};

/** Movement before a touch counts as a swipe. Less than the 10 px after which an iPhone scrolls. */
const SLOP_PX = 6;
/** At first sideways has to win clearly, so a slanted scroll never opens the menu. */
const SIDEWAYS_RATIO = 1.3;
/** After this much it only has to win: a browser that isn't scrolling by now won't any more. */
const DECIDED_PX = 16;
/** Share of the drawer's width to pull before it finishes the move by itself. */
const PULL_DISTANCE = 0.35;
/** px per ms. */
const FLICK_VELOCITY = 0.25;
/** On iPhones a swipe from the very edge is the browser's own "back". */
const IOS_EDGE_PX = 28;

const isIos = () => globalThis.CSS?.supports?.('-webkit-touch-callout', 'none') ?? false;

const isZoomedIn = () => (window.visualViewport?.scale ?? 1) > 1.01;

/** Fields, the photo viewer and rows that scroll sideways keep their own gestures. */
const hasOwnGesture = (target: EventTarget | null, drawer: HTMLElement | null) => {
  let element = target instanceof Element ? target : null;
  if (element?.closest('input, textarea, select')) return true;
  const dialog = element?.closest('[role="dialog"]');
  if (dialog && dialog !== drawer) return true;

  for (; element && element !== document.body; element = element.parentElement) {
    if (
      element.scrollWidth > element.clientWidth &&
      /auto|scroll/.test(getComputedStyle(element).overflowX)
    ) {
      return true;
    }
  }
  return false;
};

/**
 * Swipe right anywhere on the page to pull the menu in, left to push it back. The drawer
 * follows the finger, goes on at its speed when let go, and can be caught on the way.
 * Anywhere, not just from the edge: phones keep the edge for their own back gesture.
 *
 * Touch events, not pointer events: Safari takes a pointer away (`pointercancel`) as soon as a
 * sideways swipe is a pixel off level, and the menu would drop back under the finger.
 */
const useDrawerSwipe = ({ isEnabled, ...options }: DrawerSwipeOptions) => {
  // Listeners are attached once; they read the latest options through this ref.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    if (!isEnabled) return;

    const { style } = document.documentElement;
    // Only Safari scrolls the page along with a sideways swipe unless it is told not to. Elsewhere
    // `touch-action` is enough, and scrolling never has to wait for `handleMove`.
    const mustStopScrolling = isIos();
    let press: (Point & { id: number; target: EventTarget | null }) | null = null;
    let drag: { x: number; width: number; wasOpen: boolean } | null = null;
    /** The finger keeps the drawer from moving by itself. */
    let isHeld = false;
    let samples: Sample[] = [];

    // The browser scrolls up and down and leaves sideways movement to us. Zoomed in, the visitor
    // needs every direction to look around. (The variable is for the drawer, which scrolls by itself.)
    const claimSideways = () => {
      const claimed = isZoomedIn() ? 'auto' : 'pan-y pinch-zoom';
      style.touchAction = claimed;
      style.setProperty('--touch-action', claimed);
    };

    /** The finger is gone, or does something else: the drawer goes on by itself. */
    const letGo = (open = latest.current.movement.target() === 1, velocity = 0) => {
      press?.target?.removeEventListener('touchend', handleEnd as EventListener);
      press?.target?.removeEventListener('touchcancel', handleCancel);
      press = null;
      drag = null;
      if (!isHeld) return;
      isHeld = false;
      latest.current.onDragEnd(open, velocity);
    };

    const handleCancel = () => letGo();

    const handleStart = (event: TouchEvent) => {
      letGo();
      // A second finger: zooming.
      if (event.touches.length > 1 || isZoomedIn()) return;
      const { movement } = latest.current;
      const finger = event.changedTouches[0];
      if (!finger) return;
      const { identifier: id, clientX: x, clientY: y } = finger;
      if (!movement.isOut() && x < IOS_EDGE_PX && isIos()) return;

      const { target } = event;
      press = { id, x, y, target };
      samples = [{ x, y, t: event.timeStamp }];
      // If the page changes under the finger, only the element it was put on hears of its end.
      target?.addEventListener('touchend', handleEnd as EventListener);
      target?.addEventListener('touchcancel', handleCancel);
      // A finger put on the moving drawer stops it.
      isHeld = !!movement.panel()?.contains(target as Node) && movement.hold();
    };

    /** Whether the finger is swiping the drawer; undefined as long as it could still be either. */
    const isSwipe = (dx: number, dy: number, isScrolling: boolean) => {
      const distance = Math.hypot(dx, dy);
      if (distance < SLOP_PX) return undefined;
      const across = Math.abs(dx);
      const along = Math.abs(dy);
      if (across > along * (distance < DECIDED_PX ? SIDEWAYS_RATIO : 1)) {
        return latest.current.movement.isOut() || dx > 0;
      }
      return isScrolling || along >= across ? false : undefined;
    };

    const handleMove = (event: TouchEvent) => {
      const finger = [...event.changedTouches].find(({ identifier }) => identifier === press?.id);
      if (!press || !finger) return;
      const { clientX: x, clientY: y } = finger;
      const { movement, onDragStart } = latest.current;
      samples = [...samples.slice(-9), { x, y, t: event.timeStamp }];

      if (!drag) {
        const dx = x - press.x;
        const swipes = isSwipe(dx, y - press.y, !event.cancelable);
        if (swipes === undefined) return;
        if (!swipes || hasOwnGesture(event.target, movement.panel())) return letGo();

        const wasOpen = movement.target() === 1;
        isHeld = true;
        onDragStart();
        // Counted from where the slop ended, however far a quick finger is by now.
        const start = press.x + Math.sign(dx) * SLOP_PX;
        drag = { x: start, width: movement.panel()?.offsetWidth || window.innerWidth, wasOpen };
      }

      if (mustStopScrolling && event.cancelable) event.preventDefault();
      // Step by step: when the finger turns round, so does the drawer, also at its end.
      movement.moveBy((x - drag.x) / drag.width);
      drag.x = x;
    };

    const handleEnd = (event: TouchEvent) => {
      if ([...event.touches].some(({ identifier }) => identifier === press?.id)) return;
      if (!drag) return letGo();

      const { x: speed } = releaseVelocity(samples, event.timeStamp);
      const isPulledFar =
        latest.current.movement.shown() > (drag.wasOpen ? 1 - PULL_DISTANCE : PULL_DISTANCE);
      const open = Math.abs(speed) > FLICK_VELOCITY ? speed > 0 : isPulledFar;
      letGo(open, (speed * 1000) / drag.width);
    };

    claimSideways();
    window.visualViewport?.addEventListener('resize', claimSideways);
    window.addEventListener('touchstart', handleStart, { passive: true });
    window.addEventListener('touchmove', handleMove, { passive: !mustStopScrolling });
    window.addEventListener('touchend', handleEnd, { passive: true });
    window.addEventListener('touchcancel', handleCancel, { passive: true });

    return () => {
      letGo();
      style.touchAction = '';
      style.removeProperty('--touch-action');
      window.visualViewport?.removeEventListener('resize', claimSideways);
      window.removeEventListener('touchstart', handleStart);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleCancel);
    };
  }, [isEnabled]);
};

export default useDrawerSwipe;
