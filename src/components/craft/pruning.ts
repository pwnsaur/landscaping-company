import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';

import { drawFoliage, drawLand, drawShadow, growFoliage } from './land';
import { type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;

/** A tree on a stem and two low domes: `y` is the middle of the shape, `foot` where it stands. */
const SHAPES = [
  { x: 0.1, y: -0.27, wide: 0.32, high: 0.32, foot: 0.36, isDome: false, leaves: growFoliage(6, 430, 0.026) },
  { x: -0.42, y: 0.4, wide: 0.25, high: 0.27, foot: 0.4, isDome: true, leaves: growFoliage(14, 300, 0.024, { isDome: true }) },
  { x: 0.55, y: 0.46, wide: 0.2, high: 0.21, foot: 0.46, isDome: true, leaves: growFoliage(31, 230, 0.022, { isDome: true }) },
] as const;

/** Everything that has grown out of shape. It goes one shape after the other, from the left to the right. */
const SHOOTS = SHAPES.map(({ isDome, wide }, shape) => {
  const random = createRandom(23 + shape);
  const count = Math.round(wide * 90);
  return Array.from({ length: count }, (_, index) => {
    const share = index / (count - 1);
    return {
      angle: Math.PI * (isDome ? 1.04 + share * 0.92 : 0.9 + share * 1.2) + between(random, -0.05, 0.05),
      long: between(random, 0.06, 0.17) * (isDome ? 0.85 : 1),
      bend: between(random, -0.3, 0.3),
      goesAt: [0.3, 0.08, 0.62][shape]! + share * [0.34, 0.2, 0.16][shape]!,
    };
  });
});

const drawShoots = ({ ctx, done, line, oval, wind }: Frame, shape: number) => {
  const { x, y, wide, high } = SHAPES[shape]!;
  SHOOTS[shape]!.forEach(({ angle, long, bend, goesAt }, index) => {
    const gone = smooth(step(done, goesAt, 0.2));
    if (gone >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - gone;
    // Lets go and sinks a little while it fades.
    ctx.translate(x + Math.cos(angle) * wide * 0.94, y + Math.sin(angle) * high * 0.94 + gone * 0.1);
    ctx.rotate(angle + bend * gone + wind(x, index) * 0.06);
    line([[0, 0], [long * 0.55, bend * long * 0.3], [long, bend * long]], colors.grass, 0.006);
    for (let leaf = 0; leaf < 6; leaf += 1) {
      const share = 0.24 + leaf * 0.15;
      const side = leaf % 2 ? 1 : -1;
      oval(long * share, bend * long * share ** 1.4 + side * 0.012, 0.018, 0.0085, leaf % 3 ? colors.grassLight : colors.grass, side * 0.6);
    }
    ctx.restore();
  });
};

const work = (frame: Frame) => {
  const { ctx, done, shape, oval, wind } = frame;
  ctx.globalAlpha = smooth(step(done, 0, 0.12));
  ctx.lineCap = 'round';
  SHAPES.forEach(({ x, y, wide, high, foot, isDome, leaves }, index) => {
    drawShadow(frame, x, foot + 0.004, wide * 1.08);
    if (!isDome) shape([[x - 0.02, foot], [x - 0.012, y + high * 0.8], [x + 0.012, y + high * 0.8], [x + 0.02, foot]], colors.bark);
    ctx.save();
    // Leans from the foot, the higher the further.
    const lean = isDome ? 0 : wind(x, 0) * 0.007;
    ctx.transform(1, 0, -lean, 1, lean * foot, 0);
    drawShoots(frame, index);
    if (!isDome) oval(x, y, wide * 0.95, high * 0.95, colors.grass);
    drawFoliage(frame, leaves, x, y, wide, high);
    ctx.restore();
  });
  ctx.globalAlpha = 1;
};

/** Shrubs that have grown wild get their shape back. */
export const pruning: Scene = { ms: 7000, ground: drawLand, fade: { from: 0.2, to: 0.78 }, work };
