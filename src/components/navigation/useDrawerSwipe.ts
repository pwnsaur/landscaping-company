import { type RefObject, useEffect, useRef } from 'react';

import { clamp, type Point, releaseVelocity, type Sample } from '@/components/gallery/geometry';

type DrawerSwipeOptions = {
  /** Off on wide screens, where the menu is in the header. */
  isEnabled: boolean;
  isOpen: boolean;
  /** Outer element of the drawer. Its `--shown` goes from 0 (tucked away) to 1 (open). */
  drawerRef: RefObject<HTMLElement | null>;
  /** Must put the drawer on the page before it returns. */
  onDragStart: () => void;
  onDragEnd: (open: boolean) => void;
};

/** Movement before a touch counts as a swipe. */
const SLOP_PX = 8;
/** Sideways has to win clearly, so a slanted scroll never opens the menu. */
const SIDEWAYS_RATIO = 1.3;
/** Share of the drawer's width to pull before it finishes the move by itself. */
const PULL_DISTANCE = 0.35;
/** px per ms. */
const FLICK_VELOCITY = 0.4;
/** On iPhones a swipe from the very edge is the browser's own "back". */
const IOS_EDGE_PX = 28;

const isIos = () => globalThis.CSS?.supports?.('-webkit-touch-callout', 'none') ?? false;

const isZoomedIn = () => (window.visualViewport?.scale ?? 1) > 1.01;

/** Fields, the photo viewer and rows that scroll sideways keep their own gestures. */
const hasOwnGesture = (target: EventTarget | null) => {
  let element = target instanceof Element ? target : null;
  if (element?.closest('input, textarea, select, [role="dialog"]')) return true;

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
 * follows the finger and finishes the move when let go. Anywhere, not just from the edge:
 * phones keep the edge for their own back gesture.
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
    let press: (Point & { id: number }) | null = null;
    let drag: { startX: number; width: number; wasOpen: boolean; shown: number } | null = null;
    let samples: Sample[] = [];

    // The browser scrolls up and down and leaves sideways movement to us, so nothing has to
    // block scrolling. Zoomed in, the visitor needs every direction to look around.
    const claimSideways = () => {
      style.touchAction = isZoomedIn() ? '' : 'pan-y pinch-zoom';
    };

    const finish = (open: boolean) => {
      press = null;
      if (!drag) return;
      drag = null;
      latest.current.onDragEnd(open);
    };

    const abort = () => finish(drag?.wasOpen ?? false);

    const handleDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      if (!event.isPrimary) return abort();
      if (isZoomedIn() || hasOwnGesture(event.target)) return;
      if (!latest.current.isOpen && event.clientX < IOS_EDGE_PX && isIos()) return;

      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
      samples = [];
    };

    const handleMove = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      const { clientX: x, clientY: y, timeStamp: t } = event;
      samples = [...samples.slice(-9), { x, y, t }];

      if (!drag) {
        const { isOpen, drawerRef, onDragStart } = latest.current;
        const dx = x - press.x;
        const dy = Math.abs(y - press.y);
        if (Math.hypot(dx, dy) < SLOP_PX) return;
        if ((isOpen ? -dx : dx) < dy * SIDEWAYS_RATIO) {
          press = null;
          return;
        }

        onDragStart();
        const panel = drawerRef.current?.querySelector('nav');
        const width = panel?.offsetWidth || window.innerWidth;
        drag = { startX: x, width, wasOpen: isOpen, shown: Number(isOpen) };
      }

      drag.shown = clamp(Number(drag.wasOpen) + (x - drag.startX) / drag.width, 0, 1);
      latest.current.drawerRef.current?.style.setProperty('--shown', String(drag.shown));
    };

    const handleUp = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      if (!drag) return finish(false);

      const speed = releaseVelocity(samples, event.timeStamp).x;
      if (Math.abs(speed) > FLICK_VELOCITY) return finish(speed > 0);
      finish(drag.shown > (drag.wasOpen ? 1 - PULL_DISTANCE : PULL_DISTANCE));
    };

    const handleCancel = (event: PointerEvent) => {
      if (event.pointerId === press?.id) abort();
    };

    claimSideways();
    window.visualViewport?.addEventListener('resize', claimSideways);
    window.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);

    return () => {
      abort();
      style.touchAction = '';
      window.visualViewport?.removeEventListener('resize', claimSideways);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [isEnabled]);
};

export default useDrawerSwipe;
