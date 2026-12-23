import { type RefObject, useEffect, useEffectEvent } from 'react';

import { isReturningVisit } from '@/utils/pageReturn';

type Stop = () => void;

/** The code that draws on a canvas, kept once loaded, so a page that is put back draws before it is first shown. */
export type LazyEngine<Engine> = { load: () => Promise<Engine>; loaded?: Engine };

export const lazyEngine = <Engine>(load: () => Promise<Engine>): LazyEngine<Engine> => ({ load });

type Options = {
  /** Start this far before the canvas comes on screen (`IntersectionObserver` margin). */
  rootMargin?: string;
};

/**
 * Loads the drawing code when the canvas comes on screen and starts it once. `start` gets
 * `isReturning`: the page was put back by the Back button and the canvas is on screen, so it
 * should show the finished picture at once. It returns what stops the drawing.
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
      engine.loaded ??= await engine.load();
      if (isMounted) stop = onStart(engine.loaded, canvas, isReturning);
    };

    let isReturning = isReturningVisit();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void begin(isReturning);
        // Whatever the visitor scrolls to later is new to them.
        isReturning = false;
      },
      { rootMargin }
    );
    observer.observe(canvas);

    // The observer reports a frame late. By this frame the scroll position is restored.
    const firstFrame = window.requestAnimationFrame(() => {
      const { top, bottom } = canvas.getBoundingClientRect();
      if (engine.loaded && isReturning && bottom > 0 && top < window.innerHeight) void begin(true);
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
