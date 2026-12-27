import { type RefObject, useEffect, useRef } from 'react';

import { clamp, isBackSwipe, type Point, releaseVelocity, type Sample, VELOCITY_WINDOW_MS } from '@/utils/movement';

import {
  clampZoom,
  IDENTITY,
  panLimits,
  rubberBand,
  type ZoomState,
  zoomAround,
} from './geometry';

/** What the gestures can do to the viewer. Implemented by `Lightbox`. */
export type LightboxControls = {
  /** False while opening or closing: gestures are ignored then. */
  isInteractive: () => boolean;
  zoom: () => ZoomState;
  setZoom: (zoom: ZoomState, animate: boolean) => void;
  zoomLevels: () => { toggle: number; max: number };
  /** Frame of the current photo at 1×, and the photo's on-screen box (zoom included). */
  frame: () => HTMLElement | null;
  photo: () => HTMLElement | null;
  /** Horizontal drag between photos; `release` with -1/1 moves to the previous/next. */
  dragSwipe: (dx: number) => void;
  releaseSwipe: (direction: -1 | 0 | 1) => void;
  /** Vertical pull to close; `release(true)` closes. */
  dragDismiss: (dx: number, dy: number) => void;
  releaseDismiss: (close: boolean) => void;
  go: (direction: -1 | 1) => void;
  close: () => void;
};

type Gesture =
  | { kind: 'idle' }
  /** Pointer down, not yet decided what it is. */
  | { kind: 'press'; start: Point; zoom: ZoomState }
  | { kind: 'swipe'; start: Point }
  | { kind: 'dismiss'; start: Point }
  | { kind: 'pan'; start: Point; zoom: ZoomState }
  | { kind: 'pinch'; distance: number; centre: Point; zoom: ZoomState };

/** Movement before a press counts as a drag. */
const DRAG_SLOP_PX = 6;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_SLOP_PX = 30;
/** A swipe changes photo past this share of the stage width, or when flicked. */
const SWIPE_DISTANCE = 0.18;
/** A pull closes past this share of the stage height, or when flicked. */
const DISMISS_DISTANCE = 0.16;
/** px per ms. */
const FLICK_VELOCITY = 0.4;
/** A trackpad swipe of this many px moves one photo. */
const WHEEL_SWIPE_PX = 60;
/** Wheel events stop for this long between two trackpad gestures. */
const WHEEL_GESTURE_GAP_MS = 160;

const ZOOMED = 1.01;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

const contains = (element: HTMLElement | null, point: Point) => {
  const rect = element?.getBoundingClientRect();
  return (
    !!rect &&
    point.x >= rect.left &&
    point.x <= rect.right &&
    point.y >= rect.top &&
    point.y <= rect.bottom
  );
};

/**
 * Pointer, touch and trackpad handling for the photo viewer, attached to `stageRef`:
 *
 * - drag sideways: next / previous photo (follows the finger, flick or past 18 %), but not from the edge
 *   an iPhone goes back from
 * - drag up or down: close (the photo follows, the backdrop fades)
 * - double-tap, or click with a mouse: zoom to natural size at that point / back to fit
 * - pinch, or ctrl + wheel / trackpad pinch: zoom; drag or wheel while zoomed: pan
 * - two-finger trackpad swipe: next / previous photo
 * - tap or click outside the photo: close
 */
const useLightboxGestures = (stageRef: RefObject<HTMLElement | null>, controls: LightboxControls) => {
  // Handlers are attached once; they read the latest controls through this ref.
  const latest = useRef(controls);
  useEffect(() => {
    latest.current = controls;
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const c = () => latest.current;
    const pointers = new Map<number, Point>();
    let gesture: Gesture = { kind: 'idle' };
    let samples: Sample[] = [];
    let lastTap: Sample | null = null;

    const setGesture = (next: Gesture) => {
      gesture = next;
      if (next.kind === 'idle' || next.kind === 'press') delete stage.dataset.gesture;
      else stage.dataset.gesture = next.kind;
    };

    /** Point relative to the stage centre (where the frame is centred too). */
    const fromCentre = (point: Point): Point => {
      const rect = stage.getBoundingClientRect();
      return { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 };
    };

    const sizes = () => {
      const frame = c().frame();
      return {
        frame: { width: frame?.offsetWidth ?? 0, height: frame?.offsetHeight ?? 0 },
        stage: { width: stage.clientWidth, height: stage.clientHeight },
      };
    };

    const settleZoom = () => {
      const { frame, stage: stageSize } = sizes();
      c().setZoom(clampZoom(c().zoom(), frame, stageSize, c().zoomLevels().max), true);
    };

    const toggleZoom = (point: Point) => {
      const zoom = c().zoom();
      if (zoom.scale > ZOOMED) {
        c().setZoom(IDENTITY, true);
        return;
      }
      const { frame, stage: stageSize } = sizes();
      const { toggle, max } = c().zoomLevels();
      c().setZoom(clampZoom(zoomAround(zoom, toggle, fromCentre(point)), frame, stageSize, max), true);
    };

    const tap = (point: Point, pointerType: string, time: number) => {
      const onPhoto = contains(c().photo(), point);

      if (pointerType === 'mouse') {
        if (onPhoto) toggleZoom(point);
        else c().close();
        return;
      }

      if (lastTap && time - lastTap.t < DOUBLE_TAP_MS && distance(lastTap, point) < DOUBLE_TAP_SLOP_PX) {
        lastTap = null;
        toggleZoom(point);
        return;
      }

      lastTap = { ...point, t: time };
      if (!onPhoto) c().close();
    };

    /** Ends a drag without its effect (a second finger arrived, or the browser took over). */
    const abandon = () => {
      if (gesture.kind === 'swipe') c().releaseSwipe(0);
      if (gesture.kind === 'dismiss') c().releaseDismiss(false);
      if (gesture.kind === 'pan' || gesture.kind === 'pinch') settleZoom();
    };

    /** The first two, only while there are as many. */
    const twoFingers = () => [...pointers.values()] as [Point, Point];

    const holdPinch = () => {
      const [a, b] = twoFingers();
      setGesture({
        kind: 'pinch',
        distance: Math.max(distance(a, b), 1),
        centre: fromCentre(midpoint(a, b)),
        zoom: c().zoom(),
      });
    };

    /** False for a finger that wasn't on the photo. */
    const letGo = (id: number) => {
      const wasHolding = [...pointers.keys()].indexOf(id) < 2;
      if (!pointers.delete(id)) return false;
      // One of the two was lifted while a third is there: that one takes over, and the photo stays as it is.
      if (gesture.kind === 'pinch' && wasHolding && pointers.size >= 2) holdPinch();
      return true;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!c().isInteractive() || (event.pointerType === 'mouse' && event.button !== 0)) return;

      try {
        // Keep receiving moves when the finger or mouse leaves the stage.
        stage.setPointerCapture?.(event.pointerId);
      } catch {
        // Not an active pointer (e.g. a synthetic event): tracking works without capture.
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 2) {
        abandon();
        holdPinch();
        return;
      }
      if (pointers.size > 2) return;

      const start = { x: event.clientX, y: event.clientY };
      setGesture({ kind: 'press', start, zoom: c().zoom() });
      samples = [{ ...start, t: event.timeStamp }];
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      const point = { x: event.clientX, y: event.clientY };
      pointers.set(event.pointerId, point);
      samples = [...samples, { ...point, t: event.timeStamp }].filter(
        (sample) => event.timeStamp - sample.t <= VELOCITY_WINDOW_MS
      );

      if (gesture.kind === 'pinch') {
        if (pointers.size < 2) return;
        const [a, b] = twoFingers();
        const { max } = c().zoomLevels();
        const scale = rubberBand((gesture.zoom.scale * distance(a, b)) / gesture.distance, 1, max, 0.35);
        const centre = fromCentre(midpoint(a, b));
        // The photo point that was under the fingers stays under them.
        const ratio = scale / gesture.zoom.scale;
        c().setZoom(
          {
            scale,
            x: centre.x - (gesture.centre.x - gesture.zoom.x) * ratio,
            y: centre.y - (gesture.centre.y - gesture.zoom.y) * ratio,
          },
          false
        );
        return;
      }

      if (gesture.kind === 'idle' || pointers.size !== 1) return;

      const dx = point.x - gesture.start.x;
      const dy = point.y - gesture.start.y;

      if (gesture.kind === 'press') {
        if (Math.hypot(dx, dy) < DRAG_SLOP_PX) return;
        if (gesture.zoom.scale > ZOOMED) setGesture({ kind: 'pan', start: gesture.start, zoom: gesture.zoom });
        else if (Math.abs(dx) <= Math.abs(dy)) setGesture({ kind: 'dismiss', start: gesture.start });
        // Back closes the viewer on the photo that is shown: it must not turn to another one meanwhile.
        else if (dx > 0 && isBackSwipe(gesture.start.x)) setGesture({ kind: 'idle' });
        else setGesture({ kind: 'swipe', start: gesture.start });
      }

      if (gesture.kind === 'swipe') c().dragSwipe(dx);
      if (gesture.kind === 'dismiss') c().dragDismiss(dx, dy);
      if (gesture.kind === 'pan') {
        const { frame, stage: stageSize } = sizes();
        const limits = panLimits(frame, stageSize, gesture.zoom.scale);
        c().setZoom(
          {
            scale: gesture.zoom.scale,
            x: rubberBand(gesture.zoom.x + dx, -limits.x, limits.x),
            y: rubberBand(gesture.zoom.y + dy, -limits.y, limits.y),
          },
          false
        );
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!letGo(event.pointerId)) return;

      if (gesture.kind === 'pinch') {
        const [rest] = pointers.values();
        if (rest && pointers.size === 1) {
          // Lifting one finger carries on as a pan with the other.
          setGesture({ kind: 'pan', start: rest, zoom: c().zoom() });
        } else if (pointers.size === 0) {
          settleZoom();
          setGesture({ kind: 'idle' });
        }
        return;
      }
      if (pointers.size > 0 || gesture.kind === 'idle') return;

      const point = { x: event.clientX, y: event.clientY };
      const dx = point.x - gesture.start.x;
      const dy = point.y - gesture.start.y;
      const flick = releaseVelocity(samples, event.timeStamp);

      switch (gesture.kind) {
        case 'press':
          tap(point, event.pointerType, event.timeStamp);
          break;
        case 'swipe': {
          const far = stage.clientWidth * SWIPE_DISTANCE;
          const next = dx < -far || flick.x < -FLICK_VELOCITY;
          const previous = dx > far || flick.x > FLICK_VELOCITY;
          c().releaseSwipe(next && !previous ? 1 : previous && !next ? -1 : 0);
          break;
        }
        case 'dismiss':
          c().releaseDismiss(
            Math.abs(dy) > stage.clientHeight * DISMISS_DISTANCE || Math.abs(flick.y) > FLICK_VELOCITY
          );
          break;
        case 'pan':
          settleZoom();
          break;
      }
      setGesture({ kind: 'idle' });
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (!letGo(event.pointerId)) return;
      if (pointers.size > 0) return;
      abandon();
      setGesture({ kind: 'idle' });
    };

    let wheelTotal = 0;
    let wheelLocked = false;
    let wheelTimer = 0;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (!c().isInteractive()) return;

      const zoom = c().zoom();
      const { frame, stage: stageSize } = sizes();
      const { max } = c().zoomLevels();

      // Trackpad pinch (and ctrl + wheel) arrive as wheel events with ctrlKey.
      if (event.ctrlKey) {
        const scale = clamp(zoom.scale * Math.exp(-event.deltaY * 0.01), 1, max);
        const anchor = fromCentre({ x: event.clientX, y: event.clientY });
        c().setZoom(clampZoom(zoomAround(zoom, scale, anchor), frame, stageSize, max), false);
        return;
      }

      if (zoom.scale > ZOOMED) {
        c().setZoom(
          clampZoom({ ...zoom, x: zoom.x - event.deltaX, y: zoom.y - event.deltaY }, frame, stageSize, max),
          false
        );
        return;
      }

      // Two-finger swipe: one photo per gesture, ignoring the trackpad's momentum events.
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelTotal = 0;
        wheelLocked = false;
      }, WHEEL_GESTURE_GAP_MS);

      if (wheelLocked || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      wheelTotal += event.deltaX;
      if (Math.abs(wheelTotal) > WHEEL_SWIPE_PX) {
        c().go(wheelTotal > 0 ? 1 : -1);
        wheelLocked = true;
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerCancel);
    // Not passive: it has to stop the browser's own page zoom and scrolling.
    stage.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      window.clearTimeout(wheelTimer);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerCancel);
      stage.removeEventListener('wheel', onWheel);
    };
  }, [stageRef]);
};

export default useLightboxGestures;
