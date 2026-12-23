import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;
const TAU = Math.PI * 2;

/** By hand: never quite round. */
const ring = (x: number, y: number, radius: number, wobble = 0.03): Point[] =>
  Array.from({ length: 49 }, (_, index) => {
    const angle = (index / 48) * TAU * 1.02 - 1;
    const own = radius * (1 + wobble * Math.sin(angle * 3 + x * 9));
    return [x + Math.cos(angle) * own, y + Math.sin(angle) * own];
  });

const curve = (from: Point, by: Point, to: Point): Point[] =>
  Array.from({ length: 25 }, (_, index) => {
    const share = index / 24;
    const at = (axis: 0 | 1) => (1 - share) ** 2 * from[axis] + 2 * share * (1 - share) * by[axis] + share ** 2 * to[axis];
    return [at(0), at(1)];
  });

/** Lines cross a little at the corners, as they do on a drawing board. */
const box = (left: number, top: number, right: number, bottom: number, over = 0.025): Point[][] => [
  [[left - over, top], [right + over, top]],
  [[right, top - over], [right, bottom + over]],
  [[right + over, bottom], [left - over, bottom]],
  [[left, bottom + over], [left, top - over]],
];

const TREES: readonly (readonly [x: number, y: number, radius: number])[] = [
  [-0.6, -0.44, 0.17],
  [-0.33, -0.52, 0.11],
  [0.62, 0.4, 0.17],
  [0.36, 0.52, 0.1],
  [-0.66, 0.5, 0.12],
  [-0.68, 0.02, 0.09],
];
const HOUSE = [0.14, -0.6, 0.76, -0.22] as const;
const TERRACE = [0.14, -0.22, 0.58, 0] as const;
const POND = ring(-0.24, 0.28, 0.18, 0.06);
/** Stepping stones from the terrace to the pond. */
const STONES: readonly Point[] = [[0.26, 0.07], [0.19, 0.13], [0.11, 0.18], [0.03, 0.22]];
const BED = [
  ...curve([-0.5, 0.71], [-0.25, 0.54], [-0.02, 0.66]),
  ...curve([-0.02, 0.66], [0.1, 0.71], [0.16, 0.71]),
];

/** Branches from the trunk outwards, as trees are drawn on plans. */
const spokes = ([x, y, radius]: (typeof TREES)[number]): Point[][] =>
  Array.from({ length: 7 }, (_, index) => {
    const angle = (index / 7) * TAU + x * 5;
    const long = radius * (index % 2 ? 0.62 : 0.84);
    return [[x, y], [x + Math.cos(angle) * long, y + Math.sin(angle) * long]];
  });

const [houseLeft, houseTop, houseRight, houseBottom] = HOUSE;
const [terraceLeft, terraceTop, terraceRight, terraceBottom] = TERRACE;
const RIDGE = (houseTop + houseBottom) / 2;

const STROKES: Point[][] = [
  ...box(-0.86, -0.72, 0.86, 0.72),
  ...box(houseLeft, houseTop, houseRight, houseBottom, 0.015),
  [[houseLeft, houseTop], [houseLeft + 0.17, RIDGE], [houseRight - 0.17, RIDGE], [houseRight, houseTop]],
  [[houseLeft, houseBottom], [houseLeft + 0.17, RIDGE]],
  [[houseRight, houseBottom], [houseRight - 0.17, RIDGE]],
  ...box(terraceLeft, terraceTop, terraceRight, terraceBottom, 0),
  ...[1, 2, 3, 4].map((line): Point[] => [[terraceLeft + line * 0.088, terraceTop], [terraceLeft + line * 0.088, terraceBottom]]),
  [[terraceLeft, terraceTop + 0.11], [terraceRight, terraceTop + 0.11]],
  ...STONES.map(([x, y]) => ring(x, y, 0.032, 0.09)),
  POND,
  ring(-0.24, 0.28, 0.135, 0.07),
  BED,
  ...TREES.flatMap((tree) => [ring(...tree), ...spokes(tree)]),
];

const lengthOf = (points: readonly Point[]) =>
  points.reduce((sum, [x, y], index) => {
    const before = points[index - 1];
    return before ? sum + Math.hypot(x - before[0], y - before[1]) : 0;
  }, 0);

const LENGTHS = STROKES.map(lengthOf);

/** Every line is drawn at the same pace; the next one starts before the last has ended. */
const OVERLAP = 0.3;
const STARTS = LENGTHS.map((_, index) => LENGTHS.slice(0, index).reduce((sum, length) => sum + length * OVERLAP, 0));
const END = Math.max(...STARTS.map((start, index) => start + LENGTHS[index]!));

/** The first `length` of a line. */
const cut = (points: readonly Point[], length: number): Point[] => {
  const drawn: Point[] = [points[0]!];
  let left = length;
  for (let index = 1; index < points.length; index += 1) {
    const [from, to] = [points[index - 1]!, points[index]!];
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (long >= left) {
      const share = long ? left / long : 0;
      return [...drawn, [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]];
    }
    drawn.push(to);
    left -= long;
  }
  return drawn;
};

const DRAWN = 0.7;

const work = ({ ctx, done, line, shape }: Frame) => {
  // Colour comes in softly once the lines are there.
  const wash = (order: number, points: readonly Point[], color: string, strength: number) => {
    const share = smooth(step(done, DRAWN - 0.16 + order * 0.05, 0.26));
    if (!share) return;
    ctx.globalAlpha = share * strength;
    shape(points, color);
  };
  const fill = (left: number, top: number, right: number, bottom: number): Point[] => [[left, top], [right, top], [right, bottom], [left, bottom]];
  wash(0, fill(-0.86, -0.72, 0.86, 0.72), colors.hillFar, 0.42);
  wash(1, fill(...HOUSE), colors.terracotta, 0.34);
  wash(1.5, fill(...TERRACE), colors.stoneLight, 0.75);
  for (const [x, y] of STONES) wash(2, ring(x, y, 0.032, 0.09), colors.stoneLight, 0.85);
  wash(2, POND, colors.water, 0.42);
  wash(2.5, BED, colors.blossom, 0.6);
  TREES.forEach(([x, y, radius], index) => {
    // The colour doesn't keep to the line.
    wash(2.5 + index * 0.2, ring(x - 0.012, y + 0.014, radius * 0.97, 0.05), index % 2 ? colors.grassFar : colors.grassLight, 0.5);
  });

  const reached = (done / DRAWN) * END;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  STROKES.forEach((stroke, index) => {
    const long = reached - STARTS[index]!;
    if (long <= 0) return;
    ctx.globalAlpha = index < 4 ? 0.62 : 0.72;
    line(cut(stroke, long), colors.ink, index < 4 ? 0.0055 : 0.0042);
  });
  ctx.globalAlpha = 1;
};

/** A plan on the paper of the page: lines first, then colour. */
export const design: Scene = { ms: 6500, work };
