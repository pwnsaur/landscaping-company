/** Sharper than 2x is invisible on soft shapes and costs a lot of pixels. */
const MAX_PIXEL_RATIO = 2;
/**
 * What one canvas may hold, in pixels of four bytes: more than the largest laptop asks for. A canvas
 * that fills a 5K screen would take 59 MB; it is drawn a little less sharp instead.
 */
const MAX_PIXELS = 8_000_000;
/** A gap (the tab was in the background) must not make anything jump. */
const MAX_STEP_MS = 100;
/**
 * Screens that show 120 or 144 pictures a second get every other one: slow swaying looks the same and
 * costs half. Between what they take for a picture (8.3 ms) and what one with 100 takes (10 ms): a limit
 * that a screen just reaches would leave out some of its pictures and not others.
 */
const MIN_FRAME_MS = 9;

export type StageSize = {
  /** In CSS pixels, which is also what the drawing is measured in. */
  width: number;
  height: number;
  /** Canvas pixels per CSS pixel. */
  ratio: number;
};

export type Play = {
  /** The canvas has a (new) size: put things in their places. Also called once before the first picture. */
  onSize: (size: StageSize) => void;
  /** Time goes on by `ms`. Return `false` when nothing will ever move again. */
  step: (ms: number, now: number) => boolean | void;
  /** Draws the whole picture as it is now. */
  draw: (now: number) => void;
  /** No motion: a picture is drawn once and again when the size changes. */
  isStill?: boolean;
  maxStepMs?: number;
};

/** The visitor asked their device for less motion. */
export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * What every drawing on the site stands on: keeps the canvas as large and as sharp as it needs to
 * be, and runs the clock only while the canvas is on screen. A drawing says what is where
 * (`onSize`), how it moves (`step`) and how it looks (`draw`). `redraw` is for a still picture
 * that has changed; `close` stops everything and empties the canvas.
 */
export const openStage = (
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  { onSize, step, draw, isStill = false, maxStepMs = MAX_STEP_MS }: Play
) => {
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;

  const fit = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(MAX_PIXELS / (width * height || 1)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    onSize({ width, height, ratio });
  };

  const redraw = () => draw(performance.now());

  const tick = (now: number) => {
    const passed = now - last;
    if (passed < MIN_FRAME_MS) {
      frame = window.requestAnimationFrame(tick);
      return;
    }
    last = now;
    const goesOn = step(Math.min(passed, maxStepMs), now) !== false;
    draw(now);
    frame = goesOn ? window.requestAnimationFrame(tick) : 0;
  };

  const pause = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) pause();
    else if (!isStill && !frame) {
      last = performance.now();
      frame = window.requestAnimationFrame(tick);
    }
  });

  const sizes = new ResizeObserver(() => {
    // It has no size while the page is being left.
    if (!canvas.clientWidth || (canvas.clientWidth === width && canvas.clientHeight === height)) return;
    fit();
    redraw();
  });

  fit();
  redraw();
  visibility.observe(canvas);
  sizes.observe(canvas);

  return {
    redraw,
    close: () => {
      pause();
      visibility.disconnect();
      sizes.disconnect();
      // Gives the memory back now. Safari would keep it until it next cleans up, and allows a page only so much.
      canvas.width = 0;
    },
  };
};
