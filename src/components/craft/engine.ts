import { createBrush } from '@/components/planting/brush';
import { tokens } from '@/design-system';
import { breezeAt } from '@/utils/breeze';

import { bed } from './bed';
import { type Craft, REACH } from './crafts';
import { design } from './design';
import { lawn } from './lawn';
import { paving } from './paving';
import { pruning } from './pruning';
import { clamp, type Frame, type Scene } from './scene';

const colors = tokens.color.craft;

const SCENES: Record<Craft, Scene> = { design, paving, bed, lawn, pruning };

const MAX_PIXEL_RATIO = 2;
const MAX_STEP_MS = 100;
/** The title comes first. */
const START_MS = 500;

/**
 * Draws one of our jobs being done, slowly and once. After that only the site's wind moves in it. `isDone` shows the finished work at once, and so does reduced motion.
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
    const left = ((x + 1) / 2) * width;
    return 0.4 * Math.sin(seconds * 0.7 + phase) + 0.15 * Math.sin(seconds * 1.4 + phase * 2) + 2.6 * breezeAt(performance.now(), left, width);
  };

  /** The land on a sheet of its own, so it can fade out into the page without taking anything with it. */
  const drawGround = (now: Frame) => {
    if (!scene.ground || !scene.fade) return;
    scene.ground(now);
    // Like a wash of watercolour: gone towards both sides and downwards.
    const { from, to } = scene.fade;
    const fades = [
      { gradient: ctx.createLinearGradient(-1, 0, 1, 0), stops: [0, 1, 1, 0], at: [0.02, 0.32, 0.68, 0.98] },
      { gradient: ctx.createLinearGradient(0, from, 0, to), stops: [1, 0.55, 0.18, 0], at: [0, 0.4, 0.75, 1] },
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    for (const { gradient, stops, at } of fades) {
      stops.forEach((strength, index) => {
        const alpha = Math.round(strength * 255).toString(16).padStart(2, '0');
        gradient.addColorStop(at[index]!, `${colors.soil}${alpha}`);
      });
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -2, 2, 4);
    }
    ctx.restore();
  };

  const draw = () => {
    const now: Frame = { ...brush, ctx, done: clamp((elapsed - START_MS) / scene.ms), wind };
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, (REACH[craft].up * width) / 2);
    ctx.scale(width / 2, width / 2);
    drawGround(now);
    scene.work(now);
    ctx.restore();
  };

  const tick = (time: number) => {
    elapsed += Math.min(time - last, MAX_STEP_MS);
    last = time;
    draw();
    // On a plan there is no wind: once it is drawn there is nothing left to move.
    const isOver = !scene.ground && elapsed > START_MS + scene.ms;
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
