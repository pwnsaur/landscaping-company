import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';

import type { Frame } from './scene';

const colors = tokens.color.craft;

/** Where the lawn begins, seen from where you stand. */
export const HORIZON = 0.14;

/** A lawn and one hill in the haze behind it. */
export const drawLand = ({ ctx }: Frame) => {
  const slope = (left: number, middle: number, right: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-1, left);
    ctx.quadraticCurveTo(-0.1, middle, 1, right);
    ctx.lineTo(1, 1);
    ctx.lineTo(-1, 1);
    ctx.fill();
  };
  slope(HORIZON + 0.02, HORIZON - 0.17, HORIZON + 0.01, colors.hillFar);
  const lawn = ctx.createLinearGradient(0, HORIZON, 0, 0.8);
  lawn.addColorStop(0, colors.hill);
  lawn.addColorStop(1, colors.grassFar);
  slope(HORIZON + 0.04, HORIZON - 0.01, HORIZON + 0.03, lawn);
};

export type Leaf = { x: number; y: number; size: number; angle: number; tone: string };

/** A clipped, leafy shape, lit from the upper right. Radius 1 around 0,0; half of it with `isDome`. */
export const growFoliage = (seed: number, count: number, size: number, { isDome = false } = {}): Leaf[] => {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, index) => {
    const angle = isDome ? -Math.PI * random() : random() * Math.PI * 2;
    const far = Math.sqrt(random()) * 0.96;
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    const isShade = index < count * 0.34;
    const light = x * 0.4 - (isDome ? y * 1.5 + 0.7 : y * 0.8) + between(random, -0.45, 0.45) - (isShade ? 0.75 : 0);
    return {
      x,
      y,
      size: size * between(random, 0.8, 1.25) * (isShade ? 1.7 : 1),
      angle: between(random, -1.3, 1.3),
      tone: light > 0.62 ? colors.grassFar : light > 0.15 ? colors.grassLight : light > -0.4 ? colors.grass : colors.grassDeep,
    };
  });
};

export const drawFoliage = ({ oval }: Frame, leaves: readonly Leaf[], x: number, y: number, wide: number, high = wide) => {
  for (const leaf of leaves) oval(x + leaf.x * wide, y + leaf.y * high, leaf.size, leaf.size * 0.58, leaf.tone, leaf.angle);
};

/** What stands on the lawn has a soft shadow, to the left: the light comes from the right. */
export const drawShadow = ({ ctx, oval }: Frame, x: number, y: number, wide: number) => {
  const visible = ctx.globalAlpha;
  ctx.globalAlpha = visible * 0.16;
  oval(x - wide * 0.14, y, wide, wide * 0.1, colors.grassDeep);
  ctx.globalAlpha = visible;
};
