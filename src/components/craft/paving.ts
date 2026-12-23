import { between, createRandom } from '@/components/meadow/random';
import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { easeOut, type Frame, type Scene, step } from './scene';

const colors = tokens.color.craft;

const ROWS = 15;
const EDGE = 0.13;

/** The path seen from where you stand: `along` 0 is at your feet, 1 at the edge of the lawn. */
const pathAt = (along: number) => {
  const y = EDGE + 0.9 * (1 - along) ** 1.9;
  const near = (y - EDGE) / 0.9;
  return { x: 0.2 * Math.sin(along * 4.4 - 0.5) * (0.35 + near * 0.65) + 0.05, y, half: 0.028 + near * 0.36 };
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
        thick: 0.002 + 0.011 * (pathAt(near).half / 0.39),
      });
    }
  }
  return stones;
})();

const TUFTS = (() => {
  const random = createRandom(19);
  return Array.from({ length: 34 }, (_, index) => {
    const along = (index / 34) * 0.92 + between(random, 0, 0.03);
    const side = index % 2 ? 1 : -1;
    const { half } = pathAt(along);
    const [x, y] = across(along, side * between(random, 1.06, 1.3));
    return { x, y, size: 0.018 + half * 0.42 * between(random, 0.6, 1.1), seed: index, phase: random() * 6, hasFlower: random() < 0.34 };
  });
})();

const PILE = 6;

const CROWN = (() => {
  const random = createRandom(44);
  return Array.from({ length: 210 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random());
    const [x, y] = [Math.cos(angle) * far * 0.22, Math.sin(angle) * far * 0.25];
    const light = x * 3 - y * 2.6 + between(random, -0.4, 0.4) - (index < 70 ? 0.7 : 0);
    return {
      x,
      y,
      size: between(random, 0.022, 0.036),
      angle: between(random, -1.2, 1.2),
      tone: light > 0.5 ? colors.grassFar : light > 0.05 ? colors.grassLight : light > -0.4 ? colors.grass : colors.grassDeep,
    };
  });
})();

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

/** Stones are laid one by one, from your feet to the edge of the lawn; the pile beside the path gets lower. */
const inside = (frame: Frame) => {
  const { ctx, done, shape, oval, wind } = frame;
  const lawn = ctx.createLinearGradient(0, EDGE, 0, 1);
  lawn.addColorStop(0, colors.grassFar);
  lawn.addColorStop(1, colors.grass);
  ctx.fillStyle = lawn;
  ctx.beginPath();
  ctx.moveTo(-1, EDGE + 0.05);
  ctx.quadraticCurveTo(0, EDGE - 0.05, 1, EDGE + 0.06);
  ctx.lineTo(1, 1);
  ctx.lineTo(-1, 1);
  ctx.fill();

  // A tree on the way
  ctx.globalAlpha = 0.2;
  oval(-0.4, 0.262, 0.24, 0.022, colors.soil);
  ctx.globalAlpha = 1;
  shape([[-0.472, 0.26], [-0.46, -0.1], [-0.44, -0.1], [-0.428, 0.26]], colors.bark);
  const lean = wind(-0.45, 2) * 0.006;
  for (const { x, y, size, angle, tone } of CROWN) oval(-0.45 + x + lean, -0.2 + y, size, size * 0.6, tone, angle);

  // The bed the stones lie in
  const steps = Array.from({ length: 31 }, (_, index) => index / 30);
  shape([...steps.map((along) => across(along, -1.06)), ...[...steps].reverse().map((along) => across(along, 1.06))], colors.sand);

  STONES.forEach(({ corners, tone, side, thick }, index) => {
    const laid = easeOut(step(done, (index / STONES.length) * 0.9, 0.07));
    if (!laid) return;
    const drop = (1 - laid) * thick * 13;
    ctx.globalAlpha = Math.min(1, laid * 1.6);
    if (laid < 1) {
      ctx.globalAlpha *= 0.25;
      shape(corners, colors.soil);
      ctx.globalAlpha *= 4;
    }
    shape(corners.map(([x, y]) => [x, y - drop + thick] as const), side);
    shape(corners.map(([x, y]) => [x, y - drop] as const), tone);
    ctx.globalAlpha = 1;
  });

  // What is still waiting to be laid
  const waiting = Math.ceil(PILE * (1 - done / 0.86));
  ctx.globalAlpha = 0.25;
  oval(0.63, 0.625, 0.24, 0.035, colors.soil);
  ctx.globalAlpha = 1;
  for (let index = 0; index < Math.max(1, waiting); index += 1) {
    const y = 0.61 - index * 0.05;
    const slip = [0, 0.018, -0.012, 0.01, -0.02, 0.008][index]!;
    shape([[0.44 + slip, y], [0.8 + slip, y], [0.8 + slip, y - 0.036], [0.44 + slip, y - 0.036]], colors.stoneShade);
    shape([[0.44 + slip, y - 0.036], [0.8 + slip, y - 0.036], [0.77 + slip, y - 0.062], [0.49 + slip, y - 0.062]], index % 2 ? colors.stone : colors.stoneLight);
  }

  for (const tuft of [...TUFTS].reverse()) drawTuft(frame, tuft);
};

export const paving: Scene = { ms: 9000, inside };
