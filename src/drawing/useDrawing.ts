import { type RefObject, useEffect, useEffectEvent } from 'react';

import { askAgain } from '@/utils/askAgain';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';

type Stop = () => void;

/** The code that draws on a canvas, kept once loaded, so a page that is put back draws before it is first shown. */
export type LazyEngine<Engine> = { load: () => Promise<Engine>; loaded?: Engine };

export const lazyEngine = <Engine>(load: () => Promise<Engine>): LazyEngine<Engine> => ({ load });

type Options = {
  /** Start this far before the canvas comes on screen, or after it with a negative one (`IntersectionObserver` margin). */
  rootMargin?: string;
};

const isOnScreen = ({ top, bottom }: DOMRectReadOnly) => bottom > 0 && top < window.innerHeight;

/**
 * Loads the drawing code when the canvas comes on screen and starts it once. `start` gets
 * `isReturning`: the page was put back by the Back button and the canvas is on screen, so it
 * should show the finished picture at once. It returns what stops the drawing. Code that could not be
 * fetched is asked for again when the line is back.
 */
const useDrawing = <Engine>(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  engine: LazyEngine<Engine>,
  start: (engine: Engine, canvas: HTMLCanvasElement, isReturning: boolean) => Stop | undefined,
  { rootMargin = '0px' }: Options = {}
) => {
  const onStart = useEffectEvent(start);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') return;

    let isMounted = true;
    let hasStarted = false;
    let stop: Stop | undefined;

    const begin = async (isReturning: boolean) => {
      if (hasStarted) return;
      hasStarted = true;
      observer.disconnect();
      const again = askAgain(() => void draw());
      stop = again.stop;
      const draw = async () => {
        try {
          engine.loaded ??= await engine.load();
        } catch {
          if (isMounted) again.failed();
          return;
        }
        if (isMounted) stop = onStart(engine.loaded, canvas, isReturning);
      };
      await draw();
    };

    let isReturning = isReturningVisit();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // Put back in view, it doesn't wait until it has come up as far as `rootMargin` wants it.
        if (entry.isIntersecting || (isReturning && isOnScreen(entry.boundingClientRect))) void begin(isReturning);
        // Whatever the visitor scrolls to later is new to them.
        isReturning = false;
      },
      { rootMargin }
    );
    observer.observe(canvas);

    // The observer reports a frame late. By this frame the scroll position is restored.
    const firstFrame = window.requestAnimationFrame(() => {
      if (engine.loaded && isReturning && isOnScreen(canvas.getBoundingClientRect())) void begin(true);
    });

    return () => {
      isMounted = false;
      window.cancelAnimationFrame(firstFrame);
      observer.disconnect();
      stop?.();
    };
  }, [canvasRef, engine, rootMargin]);
};

export default useDrawing;
