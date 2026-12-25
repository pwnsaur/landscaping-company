import { clamp, easeOut } from '@/drawing/ease';

import { colors } from './specs';
import type { Tree } from './tree';

/** The bare tree, from its foot at 0,0. Every fork starts when the branch before it has grown. `snow` 1 lies on all of it. */
export const drawBranches = (ctx: CanvasRenderingContext2D, tree: Tree, tall: number, grown: number, snow: number) => {
  ctx.lineCap = 'round';
  ctx.strokeStyle = colors.bark;
  for (const { from, bend, to, width: thick, order } of tree.branches) {
    const share = easeOut(grown * 5 - order * 0.62);
    if (share <= 0) continue;
    // The start of a quadratic curve, cut off at `share`.
    const midX = from[0] + (bend[0] - from[0]) * share;
    const midY = from[1] + (bend[1] - from[1]) * share;
    const farX = bend[0] + (to[0] - bend[0]) * share;
    const farY = bend[1] + (to[1] - bend[1]) * share;
    ctx.lineWidth = Math.max(0.55, thick * tall * (0.4 + 0.6 * share));
    ctx.beginPath();
    ctx.moveTo(from[0] * tall, from[1] * tall);
    ctx.quadraticCurveTo(midX * tall, midY * tall, (midX + (farX - midX) * share) * tall, (midY + (farY - midY) * share) * tall);
    ctx.stroke();
  }

  if (!snow) return;
  // Snow lies on whatever isn't too steep.
  ctx.strokeStyle = colors.snow;
  ctx.globalAlpha = clamp((grown - 0.75) * 4) * snow;
  for (const { from, bend, to, width: thick, order } of tree.branches) {
    const steep = Math.abs(to[1] - from[1]) / (Math.abs(to[0] - from[0]) + 0.001);
    if (order === 0 || order > 5 || steep > 1.9) continue;
    const lift = thick * tall * 0.42 + 0.3;
    ctx.lineWidth = Math.max(0.7, thick * tall * 0.5);
    ctx.beginPath();
    ctx.moveTo(from[0] * tall, from[1] * tall - lift);
    ctx.quadraticCurveTo(bend[0] * tall, bend[1] * tall - lift, to[0] * tall, to[1] * tall - lift);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};
