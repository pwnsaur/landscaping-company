import { createBrush } from '@/components/planting/brush';
import { tokens } from '@/design-system';
import { breezeAt } from '@/utils/breeze';

import { bed } from './bed';
import type { Craft } from './crafts';
import { design } from './design';
import { lawn } from './lawn';
import { paving } from './paving';
import { pruning } from './pruning';
import { clamp, easeOut, type Frame, type Scene } from './scene';

const colors = tokens.color.craft;

const SCENES: Record<Craft, Scene> = { design, paving, bed, lawn, pruning };

const MAX_PIXEL_RATIO = 2;
const MAX_STEP_MS = 100;
const OPEN_MS = 900;
/** The work starts when the window is open. */
const START_MS = 500;
const TAU = Math.PI * 2;

/**
 * Draws one of our jobs being done, in a round window. When the work is finished the plants keep
 * moving in the site's wind. `isDone` shows the finished work at once, and so does reduced motion.
 * Returns a cleanup function.
 */
export const drawCraft = (
  canvas: HTMLCanvasElement,
  craft: Craft,
  { isDone = false }: { isDone?: boolean } = {}
): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = SCENES[craft];
  const brush = createBrush(ctx);

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let elapsed = isStill || isDone ? 60_000 : 0;
  let isOnScreen = true;

  const setUp = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const wind = (x: number, phase: number) => {
    if (isStill) return 0;
    const seconds = elapsed / 1000;
    const left = width / 2 + x * width * 0.48;
    return 0.5 * Math.sin(seconds * 0.8 + phase) + 0.25 * Math.sin(seconds * 1.7 + phase * 2) + 3.4 * breezeAt(performance.now(), left, width);
  };

  const drawSky = () => {
    ctx.fillStyle = colors.sky;
    ctx.fillRect(-1, -1, 2, 2);
    const glow = ctx.createRadialGradient(0.46, -0.42, 0, 0.46, -0.42, 0.9);
    glow.addColorStop(0, `${colors.sun}b0`);
    glow.addColorStop(1, `${colors.sun}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
    brush.oval(0.46, -0.42, 0.12, 0.12, colors.sun);
    for (const [color, left, dip, right] of [[colors.hillFar, 0.02, -0.2, -0.06], [colors.hill, 0.1, 0.16, 0.0]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-1, left);
      ctx.bezierCurveTo(-0.4, dip, 0.2, 0.2 - dip * 0.4, 1, right);
      ctx.lineTo(1, 1);
      ctx.lineTo(-1, 1);
      ctx.fill();
    }
  };

  const draw = () => {
    const radius = width * 0.48;
    const open = easeOut(elapsed / OPEN_MS);
    const now: Frame = {
      ...brush,
      ctx,
      done: clamp((elapsed - START_MS) / scene.ms),
      seconds: elapsed / 1000,
      wind,
    };
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height - radius - 2);
    ctx.scale(radius, radius);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, open, 0, TAU);
    ctx.clip();
    if (!scene.isIndoors) drawSky();
    scene.inside(now);
    ctx.restore();
    scene.over?.(now);
    ctx.restore();
  };

  const tick = (time: number) => {
    elapsed += Math.min(time - last, MAX_STEP_MS);
    last = time;
    draw();
    // A plan on a table doesn't move once it is finished.
    const isOver = scene.isIndoors && elapsed > START_MS + scene.ms;
    frame = isOver ? 0 : window.requestAnimationFrame(tick);
  };

  const play = () => {
    if (isStill || frame || !isOnScreen) return;
    last = window.performance.now();
    frame = window.requestAnimationFrame(tick);
  };

  const pause = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = Boolean(entry?.isIntersecting);
    if (isOnScreen) play();
    else pause();
  });

  const resize = new ResizeObserver(() => {
    // It has no size while the page is being left.
    if (!canvas.clientWidth || (canvas.clientWidth === width && canvas.clientHeight === height)) return;
    setUp();
    draw();
  });

  setUp();
  draw();
  visibility.observe(canvas);
  resize.observe(canvas);

  return () => {
    pause();
    visibility.disconnect();
    resize.disconnect();
  };
};
