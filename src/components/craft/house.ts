import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';

import { FINE, haze, pen, wash } from './ink';

const colors = tokens.color.craft;

/**
 * A plain house, `size` wide, standing on `y`. It was there before us and stays as it is; only what is
 * around it changes. `lit` lets the evening light come on inside.
 */
export const house = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, lit = 0) => {
  const at = (px: number, py: number): Point => [x + px * size, y - py * size];
  const fine = FINE * Math.min(1, 0.45 + size);
  const line = (points: Point[], strength: number) => {
    ctx.globalAlpha = strength;
    pen(ctx, points, colors.ink, () => fine);
    ctx.globalAlpha = 1;
  };
  const walls = [at(-0.46, 0), at(-0.46, 0.33), at(0.46, 0.33), at(0.46, 0)];
  const roof = [at(-0.53, 0.31), at(-0.38, 0.64), at(0.38, 0.64), at(0.53, 0.31)];
  const chimney = [at(0.16, 0.62), at(0.16, 0.77), at(0.25, 0.77), at(0.25, 0.62)];
  for (const [points, tone, strength] of [
    [chimney, colors.stoneShade, 0.45],
    [walls, colors.stoneLight, 0.55],
    [roof, colors.stoneShade, 0.5],
  ] as const) {
    wash(ctx, points, colors.paper, 1, 0);
    wash(ctx, points, tone, strength, 0);
    line([...points, points[0]!], 0.6);
  }
  // Boards and the rows of the roof, only hinted at
  for (const row of [0.42, 0.53]) line([at(-0.47 + (row - 0.31) * 0.42, row), at(0.1 + row * 0.2, row)], 0.18);
  for (const [left, right, bottom, top] of [[-0.33, -0.19, 0.12, 0.24], [0.19, 0.33, 0.12, 0.24], [-0.06, 0.07, 0, 0.23]] as const) {
    const opening = [at(left, bottom), at(left, top), at(right, top), at(right, bottom)];
    wash(ctx, opening, colors.bark, 0.45 * (1 - lit * 0.8), 0);
    if (lit) wash(ctx, opening, colors.gold, 0.85 * lit, 0);
    line([...opening, opening[0]!], 0.5);
    if (lit) haze(ctx, ...at((left + right) / 2, (bottom + top) / 2), size * 0.34, size * 0.3, colors.gold, 0.4 * lit);
  }
};
