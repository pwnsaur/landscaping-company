import { between, createRandom } from '@/components/meadow/random';
import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { drawFoliage, drawLand, drawShadow, growFoliage, HORIZON } from './land';
import { type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;

const ROWS = 15;
const EDGE = HORIZON - 0.005;

/** The path seen from where you stand: `along` 0 is at your feet, 1 at the edge of the lawn. */
const pathAt = (along: number) => {
  const y = EDGE + 0.72 * (1 - along) ** 1.9;
  const near = (y - EDGE) / 0.72;
  return { x: 0.2 * Math.sin(along * 4.4 - 0.5) * (0.35 + near * 0.65) + 0.05, y, half: 0.028 + near * 0.33 };
};

/** Across the path at one place: -1 is its left edge, 1 its right. */
const across = (along: number, share: number): Point => {
  const { x, y, half } = pathAt(along);
  return [x + share * half, y];
};

type Stone = { corners: Point[]; tone: string; side: string; thick: number };

const STONES: Stone[] = (() => {
  const random = createRandom(8);
  const stones: Stone[] = [];
  for (let row = 0; row < ROWS; row += 1) {
    const [near, far] = [row / ROWS + 0.006, (row + 1) / ROWS - 0.006];
    const cuts = row % 2 ? [-0.94, -0.3, 0.36, 0.94] : [-0.94, between(random, -0.06, 0.1), 0.94];
    for (let index = 0; index < cuts.length - 1; index += 1) {
      const [left, right] = [cuts[index]! + 0.025, cuts[index + 1]! - 0.025];
      const tone = random();
      stones.push({
        corners: [across(near, left), across(near, right), across(far, right), across(far, left)],
        tone: tone < 0.34 ? colors.stone : tone < 0.7 ? colors.stoneLight : colors.stonePale,
        side: colors.stoneShade,
        thick: 0.002 + 0.011 * (pathAt(near).half / 0.36),
      });
    }
  }
  return stones;
})();

const TUFTS = (() => {
  const random = createRandom(19);
  return Array.from({ length: 30 }, (_, index) => {
    const along = 0.2 + (index / 30) * 0.74 + between(random, 0, 0.03);
    const side = index % 2 ? 1 : -1;
    const { half } = pathAt(along);
    const [x, y] = across(along, side * between(random, 1.06, 1.3));
    return { x, y, size: 0.018 + half * 0.42 * between(random, 0.6, 1.1), seed: index, phase: random() * 6, hasFlower: random() < 0.34 };
  });
})();

const CROWN = growFoliage(44, 420, 0.019);

const drawTuft = ({ ctx, oval, line, wind }: Frame, { x, y, size, seed, phase, hasFlower }: (typeof TUFTS)[number]) => {
  const random = createRandom(seed + 60);
  const sway = wind(x, phase) * 0.12;
  for (let blade = 0; blade < 6; blade += 1) {
    const lean = (blade - 2.5) / 3 + between(random, -0.1, 0.1);
    const high = between(random, 0.55, 1);
    ctx.fillStyle = blade % 2 ? colors.grassDeep : colors.grass;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.07, y);
    ctx.quadraticCurveTo(x + lean * size * 0.2, y - size * high * 0.7, x + (lean * 0.6 + sway) * size, y - size * high);
    ctx.quadraticCurveTo(x + lean * size * 0.3 + size * 0.07, y - size * high * 0.5, x + size * 0.07, y);
    ctx.fill();
  }
  if (!hasFlower) return;
  const [tipX, tipY] = [x + sway * size, y - size * 1.15];
  line([[x, y], [tipX, tipY]], colors.grass, size * 0.05);
  oval(tipX, tipY, size * 0.13, size * 0.11, seed % 3 ? colors.petal : colors.lupin);
  oval(tipX, tipY, size * 0.05, size * 0.045, colors.gold);
};

const ground = (frame: Frame) => {
  drawLand(frame);
  // The bed the stones lie in
  const steps = Array.from({ length: 31 }, (_, index) => index / 30);
  frame.shape(
    [...steps.map((along) => across(along, -1.05)), ...[...steps].reverse().map((along) => across(along, 1.05))],
    colors.sand
  );

  // The nearest stones fade with the ground they lie in.
  const { ctx, done, shape } = frame;
  STONES.forEach(({ corners, tone, side, thick }, index) => {
    const laid = smooth(step(done, (index / STONES.length) * 0.8, 0.2));
    if (!laid) return;
    const drop = (1 - laid) * thick * 3;
    ctx.globalAlpha = laid;
    shape(corners.map(([x, y]) => [x, y - drop + thick] as const), side);
    shape(corners.map(([x, y]) => [x, y - drop] as const), tone);
    ctx.globalAlpha = 1;
  });
};

/** Stones settle one after the other, from your feet to the edge of the lawn. */
const work = (frame: Frame) => {
  const { ctx, done, shape, wind } = frame;
  ctx.globalAlpha = smooth(step(done, 0, 0.25));
  drawShadow(frame, -0.44, 0.27, 0.24);
  shape([[-0.462, 0.27], [-0.452, -0.12], [-0.434, -0.12], [-0.42, 0.27]], colors.bark);
  drawFoliage(frame, CROWN, -0.443 + wind(-0.45, 2) * 0.006, -0.24, 0.23, 0.27);
  for (const tuft of [...TUFTS].reverse()) drawTuft(frame, tuft);
  ctx.globalAlpha = 1;
};

export const paving: Scene = { ms: 6500, ground, fade: { from: 0.2, to: 0.82 }, work };
