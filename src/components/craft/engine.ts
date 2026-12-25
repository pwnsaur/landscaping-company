import { wantsStill } from '@/design-system';
import { breezeAt } from '@/drawing/breeze';
import { clamp } from '@/drawing/ease';
import { openStage } from '@/drawing/stage';

import { bed } from './bed';
import { type Craft, REACH } from './crafts';
import { design } from './design';
import { lawn } from './lawn';
import { paving } from './paving';
import { pruning } from './pruning';
import { type Frame, type Scene } from './scene';

const SCENES: Record<Craft, Scene> = { design, paving, bed, lawn, pruning };

/** The place as it was is there from the first moment. This is the time to take it in, no more. */
const START_MS = 700;
/** The picture itself comes softly, not from one frame to the next. */
const APPEAR_MS = 450;

/**
 * An ordinary place that turns into what we make of it, slowly and once. After that only the site's
 * wind moves in it. `isDone` shows it finished at once, and so does reduced motion.
 * Returns a cleanup function.
 */
export const drawCraft = (
  canvas: HTMLCanvasElement,
  craft: Craft,
  { isDone = false }: { isDone?: boolean } = {}
): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const isStill = wantsStill();
  const scene = SCENES[craft];

  let width = 0;
  let height = 0;
  let elapsed = isStill || isDone ? 60_000 : 0;

  const wind = (x: number, phase: number) => {
    if (isStill) return 0;
    const seconds = elapsed / 1000;
    const left = ((x + 1) / 2) * width;
    return 0.4 * Math.sin(seconds * 0.7 + phase) + 0.15 * Math.sin(seconds * 1.4 + phase * 2) + 2.6 * breezeAt(performance.now(), left, width);
  };

  const draw = () => {
    const now: Frame = {
      ctx,
      done: clamp((elapsed - START_MS) / scene.ms),
      after: isStill ? 0 : Math.max(0, elapsed - START_MS - scene.ms) / 1000,
      wind,
    };
    canvas.style.opacity = String(clamp(elapsed / APPEAR_MS));
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, (REACH[craft].up * width) / 2);
    ctx.scale(width / 2, width / 2);
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    scene.draw(now);
    ctx.restore();
  };

  return openStage(canvas, ctx, {
    onSize: (size) => {
      ({ width, height } = size);
    },
    step: (ms) => {
      elapsed += ms;
      return !scene.isStill || elapsed <= START_MS + scene.ms;
    },
    draw,
    isStill,
  }).close;
};
