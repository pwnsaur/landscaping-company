import { tokens } from '@/design-system';

import type { Brush } from './brush';
import type { Robin } from './robin';



const colors = tokens.color.planting;

type RobinLook = {
  size: number;
  seconds: number;
  /** No breath and no flick of the tail. */
  isStill: boolean;
};

/** The bird with its feet at 0,0. */
export const paintRobin = (
  ctx: CanvasRenderingContext2D,
  { line, shape, oval }: Brush,
  { isFlying, facing }: Robin,
  { size, seconds, isStill }: RobinLook
) => {
  const breath = isStill || isFlying ? 0 : 0.02 * Math.sin(seconds * 3.4);
  ctx.save();
  ctx.scale(size * facing, size);
  if (!isFlying) {
    line([[-0.06, -0.2], [-0.08, 0.02]], colors.birdDeep, 0.05);
    line([[0.12, -0.2], [0.1, 0.02]], colors.birdDeep, 0.05);
  }
  ctx.translate(0, -0.62);
  ctx.rotate(isFlying ? 0.12 : -0.32);
  // Tail, body, belly, breast, head
  const flick = isStill || isFlying ? 0 : 0.22 * Math.max(0, Math.sin(seconds * 0.9)) ** 24;
  shape([[-0.42, -0.1], [-1.02, 0.1 - flick], [-1, 0.24 - flick], [-0.4, 0.16]], colors.birdDeep);
  oval(0, 0, 0.56, 0.42 + breath, colors.bird);
  oval(0.06, 0.16, 0.42, 0.27, colors.birdBelly);
  oval(0.32, -0.06, 0.31, 0.33 + breath, colors.birdBreast);
  oval(0.4, -0.4, 0.31, 0.29, colors.bird);
  oval(0.52, -0.33, 0.2, 0.2, colors.birdBreast);
  shape([[0.68, -0.43], [0.9, -0.36], [0.68, -0.31]], colors.birdDeep);
  oval(0.49, -0.45, 0.045, 0.045, colors.soilDeep);

  if (isFlying) {
    const beat = Math.sin(seconds * 34);
    shape([[-0.2, -0.16], [0.2, -0.2], [-0.12, -0.2 - beat * 0.95], [-0.5, -0.1 - beat * 0.75]], colors.birdDeep);
  } else {
    oval(-0.14, -0.02, 0.36, 0.2, colors.birdDeep, 0.22);
  }
  ctx.restore();
};
