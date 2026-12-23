import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { clamp, easeOut, type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;
const TAU = Math.PI * 2;

const ring = (x: number, y: number, radius: number, wobble = 0): Point[] =>
  Array.from({ length: 41 }, (_, index) => {
    const angle = (index / 40) * TAU - 1;
    const own = radius * (1 + wobble * Math.sin(angle * 3 + x * 9));
    return [x + Math.cos(angle) * own, y + Math.sin(angle) * own];
  });

const curve = (from: Point, by: Point, to: Point): Point[] =>
  Array.from({ length: 25 }, (_, index) => {
    const share = index / 24;
    const at = (axis: 0 | 1) => (1 - share) ** 2 * from[axis] + 2 * share * (1 - share) * by[axis] + share ** 2 * to[axis];
    return [at(0), at(1)];
  });

/** What is on the plan, in the order it is drawn. The sheet reaches from -0.72,-0.52 to 0.72,0.52. */
const TREES: readonly (readonly [number, number, number])[] = [
  [-0.46, -0.24, 0.12],
  [-0.25, -0.31, 0.085],
  [0.5, 0.22, 0.12],
  [0.3, 0.32, 0.08],
  [-0.5, 0.28, 0.09],
];
const POND = ring(-0.2, 0.17, 0.13, 0.12);
const WALK_NEAR = curve([0.08, -0.12], [0.02, 0.12], [0.1, 0.42]);
const WALK_FAR = curve([0.17, -0.12], [0.13, 0.12], [0.21, 0.42]);
const BED = [
  ...curve([-0.62, -0.05], [-0.36, -0.16], [-0.11, -0.05]),
  ...curve([-0.11, -0.05], [-0.09, 0.02], [-0.2, 0]),
  ...curve([-0.2, 0], [-0.38, -0.04], [-0.62, 0.04]),
];
const FLOWERS: readonly Point[] = [[-0.55, -0.02], [-0.47, -0.055], [-0.4, -0.04], [-0.33, -0.075], [-0.26, -0.045], [-0.18, -0.04]];
const HOUSE: Point[] = [[0.02, -0.4], [0.52, -0.4], [0.52, -0.12], [0.02, -0.12], [0.02, -0.4]];

const STROKES: Point[][] = [
  [[-0.62, -0.42], [0.62, -0.42], [0.62, 0.42], [-0.62, 0.42], [-0.62, -0.42]],
  HOUSE,
  [[0.02, -0.4], [0.14, -0.26], [0.4, -0.26], [0.52, -0.4]],
  [[0.52, -0.12], [0.4, -0.26]],
  [[0.02, -0.12], [0.14, -0.26]],
  WALK_NEAR,
  WALK_FAR,
  POND,
  BED,
  ...TREES.map(([x, y, radius]) => ring(x, y, radius, 0.05)),
];

const lengthOf = (points: readonly Point[]) =>
  points.reduce((sum, [x, y], index) => {
    const before = points[index - 1];
    return before ? sum + Math.hypot(x - before[0], y - before[1]) : 0;
  }, 0);

/** A pencil at one pace, and a short way through the air to the next line. */
const LIFT = 0.16;
const LENGTHS = STROKES.map(lengthOf);
const TOTAL = LENGTHS.reduce((sum, length) => sum + length + LIFT, 0);

/** The first `length` of a line, and where it stops. */
const cut = (points: readonly Point[], length: number): Point[] => {
  const drawn: Point[] = [points[0]!];
  let left = length;
  for (let index = 1; index < points.length; index += 1) {
    const [from, to] = [points[index - 1]!, points[index]!];
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (long >= left) {
      const share = long ? left / long : 0;
      drawn.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
      return drawn;
    }
    drawn.push(to);
    left -= long;
  }
  return drawn;
};

const DRAWN = 0.78;
const REST: Point = [0.42, 0.68];

const pencil = ({ ctx, shape }: Frame, [x, y]: Point, turn: number, lift: number) => {
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.rotate(turn);
  shape([[0, 0], [0.07, -0.024], [0.07, 0.024]], colors.pencilWood);
  shape([[0, 0], [0.024, -0.0085], [0.024, 0.0085]], colors.ink);
  shape([[0.07, -0.024], [0.62, -0.024], [0.62, 0.024], [0.07, 0.024]], colors.pencil);
  shape([[0.07, -0.024], [0.62, -0.024], [0.62, -0.008], [0.07, -0.008]], colors.pencilLight);
  shape([[0.62, -0.024], [0.66, -0.024], [0.66, 0.024], [0.62, 0.024]], colors.stoneLight);
  ctx.restore();
};

const over = (frame: Frame) => {
  const { ctx, done, line, shape, oval } = frame;
  ctx.save();
  ctx.globalAlpha *= easeOut(done * 9);
  ctx.rotate(-0.07);

  // The sheet and its shadow
  const visible = ctx.globalAlpha;
  ctx.globalAlpha = visible * 0.16;
  shape([[-0.7, -0.48], [0.75, -0.48], [0.76, 0.57], [-0.69, 0.57]], colors.soil);
  ctx.globalAlpha = visible;
  shape([[-0.72, -0.52], [0.72, -0.52], [0.72, 0.52], [-0.72, 0.52]], colors.paper);

  // Colour comes in once the lines are there.
  const wash = (index: number, points: readonly Point[], color: string, strength = 0.75) => {
    const share = smooth(step(done, DRAWN - 0.2 + index * 0.045, 0.2));
    if (!share) return;
    ctx.globalAlpha = visible * share * strength;
    shape(points, color);
    ctx.globalAlpha = visible;
  };
  wash(0, STROKES[0]!, colors.grassFar, 0.42);
  wash(1, [...WALK_NEAR, ...[...WALK_FAR].reverse()], colors.stoneLight, 1);
  wash(2, HOUSE, colors.terracotta, 0.5);
  wash(3, POND, colors.water, 0.8);
  wash(4, BED, colors.blossom);
  TREES.forEach(([x, y, radius], index) => {
    wash(4 + index * 0.6, ring(x, y, radius, 0.05), index % 2 ? colors.grassLight : colors.grass);
  });

  // The lines, one after the other
  let left = clamp(done / DRAWN) * TOTAL;
  let tip: Point = STROKES[0]![0]!;
  let lift = 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [index, stroke] of STROKES.entries()) {
    if (left <= 0) break;
    const length = LENGTHS[index]!;
    const drawn = cut(stroke, left);
    line(drawn, colors.ink, index === 0 ? 0.011 : 0.0075);
    tip = drawn.at(-1)!;
    left -= length;
    const next = STROKES[index + 1]?.[0];
    if (left > 0 && left < LIFT && next) {
      const share = smooth(left / LIFT);
      const from = stroke.at(-1)!;
      tip = [from[0] + (next[0] - from[0]) * share, from[1] + (next[1] - from[1]) * share];
      lift = Math.sin(share * Math.PI) * 0.05;
    }
    left -= LIFT;
  }
  FLOWERS.forEach(([x, y], index) => {
    const size = 0.016 * easeOut(step(done, DRAWN + 0.06 + index * 0.02, 0.08));
    if (size) oval(x, y, size, size, index % 2 ? colors.petal : colors.terracotta);
  });
  TREES.forEach(([x, y], index) => {
    if (done > DRAWN - 0.16 + index * 0.03) oval(x, y, 0.011, 0.011, colors.ink);
  });

  // Then the pencil is put down beside the sheet.
  const put = smooth(step(done, DRAWN + 0.02, 0.16));
  pencil(
    frame,
    [tip[0] + (REST[0] - tip[0]) * put, tip[1] + (REST[1] - tip[1]) * put],
    -0.95 + (0.95 - Math.PI - 0.06) * put,
    lift + Math.sin(put * Math.PI) * 0.12
  );
  ctx.restore();
};

/** A plan takes shape on paper: lines first, then colour. */
export const design: Scene = {
  ms: 9000,
  isIndoors: true,
  inside: ({ ctx, line }) => {
    ctx.fillStyle = colors.table;
    ctx.fillRect(-1, -1, 2, 2);
    // Boards
    for (const y of [-0.62, -0.18, 0.27, 0.72]) line([[-1, y + 0.03], [1, y - 0.03]], colors.tableLine, 0.008);
  },
  over,
};
