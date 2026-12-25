import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';
import { easeOut, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import type { Brush } from './brush';

const colors = tokens.color.planting;

type Leaf = { x: number; y: number; size: number; angle: number; tone: string; phase: number; opens: number };
type Twig = { from: Point; bend: Point; to: Point; width: number };

/** A young tree: a thin trunk and a light crown. In tree heights, the foot at 0,0. */
export const growSapling = () => {
  const random = createRandom(12);
  const twigs: Twig[] = [];
  const leaves: Leaf[] = [];
  const trunkAt = (up: number): Point => [0.018 * Math.sin(up * 3.2), -up];

  for (let index = 0; index < 13; index += 1) {
    const up = 0.4 + index * 0.042;
    const side = index % 2 ? 1 : -1;
    const length = (0.25 - Math.abs(up - 0.56) * 0.36) * between(random, 0.82, 1.12);
    const from = trunkAt(up);
    const rise = between(random, 0.5, 0.85);
    const to: Point = [from[0] + side * length * 0.86, from[1] - length * rise];
    twigs.push({ from, bend: [from[0] + side * length * 0.5, from[1] - length * rise * 0.28], to, width: 0.008 });

    for (let leaf = 0; leaf < 34; leaf += 1) {
      const along = between(random, up > 0.5 ? 0.02 : 0.3, 1.08);
      const x = from[0] + (to[0] - from[0]) * along + between(random, -0.042, 0.042);
      const y = from[1] + (to[1] - from[1]) * along ** 1.3 + between(random, -0.045, 0.04);
      // The light comes from the left, where the sun is.
      const light = -x * 2.4 - (y + 0.68) * 1.5 + between(random, -0.42, 0.42);
      leaves.push({
        x,
        y,
        size: between(random, 0.011, 0.019),
        angle: between(random, -1.1, 1.1) + side * 0.5,
        tone: light > 0.42 ? colors.leafPale : light > 0.05 ? colors.leafLight : light > -0.35 ? colors.leaf : colors.leafDeep,
        phase: random() * TAU,
        opens: random(),
      });
    }
  }
  // The youngest leaves, around the top of the trunk.
  for (let leaf = 0; leaf < 46; leaf += 1) {
    const x = between(random, -0.062, 0.062);
    leaves.push({
      x: trunkAt(0.92)[0] + x,
      y: -0.95 + Math.abs(x) * 0.7 + between(random, -0.05, 0.09),
      size: between(random, 0.011, 0.018),
      angle: between(random, -1.2, 1.2),
      tone: x < 0.01 ? colors.leafPale : colors.leafLight,
      phase: random() * TAU,
      opens: between(random, 0.6, 1),
    });
  }
  // Shade first, light on top.
  const depth = [colors.leafDeep, colors.leaf, colors.leafLight, colors.leafPale] as string[];
  leaves.sort((a, b) => depth.indexOf(a.tone) - depth.indexOf(b.tone));
  return { twigs, leaves, trunkAt };
};

type SaplingLook = {
  /** How far the leaves have come out, 0 to 1. */
  grown: number;
  /** How far a leaf turns in the wind right now, by its own rhythm. */
  flutterOf: (phase: number) => number;
};

/** The tree with its foot at 0,0. */
export const paintSapling = (
  ctx: CanvasRenderingContext2D,
  { oval }: Brush,
  { twigs, leaves, trunkAt }: ReturnType<typeof growSapling>,
  { grown, flutterOf }: SaplingLook
) => {
  ctx.strokeStyle = colors.bark;
  for (const [low, high, thick] of [[0, 0.4, 0.02], [0.38, 0.7, 0.014], [0.68, 0.93, 0.008]] as const) {
    const [start, middle, end] = [trunkAt(low), trunkAt((low + high) / 2), trunkAt(high)];
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.quadraticCurveTo(...middle, ...end);
    ctx.stroke();
  }
  for (const { from, bend: by, to, width: thick } of twigs) {
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.quadraticCurveTo(...by, ...to);
    ctx.stroke();
  }
  for (const { x: leafX, y, size, angle, tone, phase, opens } of leaves) {
    const open = easeOut((grown - opens * 0.6) / 0.4);
    if (!open) continue;
    const flutter = flutterOf(phase);
    oval(leafX, y, size * open, size * 0.6 * open, tone, angle + flutter);
  }
};
