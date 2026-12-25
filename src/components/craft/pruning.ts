import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import { curve } from '@/drawing/curve';
import { mix, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import { FINE, haze, leaf, pen, placeOn, upTo } from './ink';
import { type Frame, grow, type Scene, step } from './scene';

const colors = tokens.color.craft;

/** The old wood. It comes in from the side of the words, like the line under the other drawings. */
const BRANCH = curve([[-1.02, 0.5], [-0.7, 0.46], [-0.4, 0.33], [-0.12, 0.25], [0.16, 0.1]], { parts: 16 });
/** What was too long and dry. */
const OLD = curve([[0.16, 0.1], [0.34, 0.02], [0.5, 0.0], [0.7, -0.1], [0.86, -0.12]], { parts: 10 });
/** What grows from the bud below the cut. */
const SHOOT = curve([[0.085, 0.13], [0.16, -0.05], [0.165, -0.27], [0.21, -0.47], [0.31, -0.62]], { parts: 14 });

/** Everything that has grown across it over the years, and when each piece goes. */
const TANGLE = [
  { points: curve([[-0.5, 0.375], [-0.36, 0.1], [-0.1, -0.05], [0.2, -0.36], [0.24, -0.6]], { parts: 10 }), thick: 0.02, from: 0, turn: -1 },
  { points: curve([[0.02, 0.18], [-0.05, -0.1], [-0.28, -0.3], [-0.36, -0.55]], { parts: 10 }), thick: 0.018, from: 0.06, turn: 1 },
  { points: curve([[-0.28, 0.3], [-0.05, 0.02], [0.3, -0.12], [0.62, -0.42]], { parts: 10 }), thick: 0.019, from: 0.12, turn: 1 },
  { points: curve([[0.08, 0.15], [0.18, 0.3], [0.42, 0.34], [0.6, 0.48]], { parts: 10 }), thick: 0.016, from: 0.18, turn: 1 },
  { points: OLD, thick: 0.034, from: 0.25, turn: 1 },
];

const thickAt = (share: number) => mix(0.066, 0.036, share);

const BARK = (() => {
  const random = createRandom(6);
  return Array.from({ length: 54 }, () => {
    const at = random() * 0.94;
    return { at, long: between(random, 0.015, 0.05), side: between(random, -0.42, 0.42), much: between(random, 0.15, 0.45) };
  });
})();

const LEAVES = [
  { at: 0.14, side: 1, long: 0.17 },
  { at: 0.28, side: -1, long: 0.25 },
  { at: 0.42, side: 1, long: 0.28 },
  { at: 0.57, side: -1, long: 0.26 },
  { at: 0.71, side: 1, long: 0.21 },
  { at: 0.84, side: -1, long: 0.13 },
] as const;

/** Two short spurs on the old wood that have always been there. */
const SPURS = [
  { at: 0.42, points: [[0, 0], [0.03, -0.09], [0.09, -0.15]], leaves: [[-0.6, 0.19], [0.35, 0.23], [1.2, 0.16]] },
  { at: 0.7, points: [[0, 0], [-0.01, 0.06], [0.03, 0.1]], leaves: [[0.1, 0.16], [1.2, 0.18]] },
] as const;

/** An apple blossom, seen a little from the side. */
const blossom = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number, open: number, seed: number) => {
  if (!open) return;
  const random = createRandom(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size * mix(1, 0.78, open));
  for (let index = 0; index < 5; index += 1) {
    const whole = (index / 5) * TAU;
    const angle = -Math.PI / 2 + (((whole + Math.PI) % TAU) - Math.PI) * mix(0.12, 1, open) + between(random, -0.06, 0.06);
    const [long, wide] = [mix(0.55, 1, open), mix(0.2, 0.52, open)];
    ctx.save();
    ctx.rotate(angle);
    const petal = () => {
      ctx.beginPath();
      ctx.moveTo(0.06, 0);
      ctx.bezierCurveTo(long * 0.25, -wide * 0.9, long * 0.75, -wide * 1.25, long, -wide * 0.25);
      ctx.quadraticCurveTo(long * 0.95, 0, long, wide * 0.22);
      ctx.bezierCurveTo(long * 0.78, wide * 1.2, long * 0.25, wide * 0.9, 0.06, 0);
    };
    petal();
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.paper;
    ctx.fill();
    const blush = ctx.createLinearGradient(0, 0, long, 0);
    blush.addColorStop(0, `${colors.blossom}22`);
    blush.addColorStop(0.55, `${colors.blossom}55`);
    blush.addColorStop(1, `${colors.blossom}c8`);
    ctx.fillStyle = blush;
    ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = colors.terracotta;
    ctx.lineWidth = (FINE * 0.6) / size;
    ctx.stroke();
    ctx.restore();
  }
  for (let index = 0; index < 11; index += 1) {
    const angle = (index / 11) * TAU + 0.2;
    const far = between(random, 0.24, 0.42) * open;
    ctx.globalAlpha = 0.5 * open;
    ctx.strokeStyle = colors.grassLight;
    ctx.lineWidth = (FINE * 0.5) / size;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
    ctx.stroke();
    ctx.globalAlpha = open;
    ctx.fillStyle = colors.gold;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * far, Math.sin(angle) * far, 0.05, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
};

const drawWood = (ctx: CanvasRenderingContext2D, points: readonly Point[], thick: (share: number) => number, strength: number) => {
  ctx.globalAlpha = strength * 0.55;
  pen(ctx, points, colors.bark, thick);
  // Darker below, where the light doesn't reach
  ctx.globalAlpha = strength * 0.42;
  pen(ctx, points.map(([x, y], index): Point => [x, y + thick(index / (points.length - 1)) * 0.27]), colors.soil, (t) => thick(t) * 0.44);
  ctx.globalAlpha = strength * 0.7;
  for (const side of [-0.5, 0.5]) {
    pen(ctx, points.map(([x, y], index): Point => [x, y + side * thick(index / (points.length - 1))]), colors.ink, (t) => FINE * (0.7 + 0.4 * Math.sin(t * 23 + side * 4)));
  }
  ctx.globalAlpha = 1;
};

const draw = ({ ctx, done, wind }: Frame) => {
  haze(ctx, 0.2, -0.2, 0.7, 0.62, colors.grassFar, 0.18 * grow(done, 0.32, 0.5));

  // The whole drawing is one branch, so it moves as one.
  ctx.save();
  const bob = wind(0, 0) * 0.006;
  ctx.translate(-1, 0.5);
  ctx.rotate(bob);
  ctx.translate(1, -0.5);

  drawWood(ctx, BRANCH, thickAt, 1);
  for (const { at, long, side, much } of BARK) {
    ctx.globalAlpha = much;
    pen(
      ctx,
      Array.from({ length: 6 }, (_, index): Point => {
        const place = placeOn(BRANCH, at + (long * index) / 5);
        return [place.x, place.y + side * thickAt(at)];
      }),
      colors.soil,
      (t) => FINE * 0.8 * Math.sin(Math.PI * t)
    );
  }

  // Too long, too dense, dry: it is taken away piece by piece.
  for (const { points, thick, from, turn } of TANGLE) {
    const gone = step(done, from, 0.12);
    if (gone >= 1) continue;
    const [x, y] = points[0]!;
    ctx.save();
    ctx.translate(x + gone * 0.05 * turn, y + gone ** 2 * 0.45);
    ctx.rotate(gone * 0.35 * turn);
    ctx.translate(-x, -y);
    drawWood(ctx, points, (t) => mix(thick, thick * 0.25, t), (1 - gone) * 0.75);
    ctx.globalAlpha = 1 - gone;
    for (const at of [0.38, 0.62, 0.84, 1]) {
      const place = placeOn(points, at);
      leaf(ctx, place.x, place.y, place.angle + (at > 0.7 ? 1.1 : -1), 0.085, 0.034, { tone: at === 0.62 ? colors.stone : colors.stoneShade, curl: 0.45, open: 0.6, veins: 0 });
    }
    ctx.restore();
  }

  // The cut: slanting, clean, pale.
  const cut = step(done, 0.25, 0.04);
  if (cut) {
    ctx.save();
    ctx.translate(0.158, 0.1);
    ctx.rotate(-0.95);
    ctx.globalAlpha = cut;
    ctx.fillStyle = colors.stonePale;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.012, 0.0235, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = colors.bark;
    ctx.lineWidth = FINE * 0.8;
    ctx.stroke();
    ctx.globalAlpha = cut * 0.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.0055, 0.012, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  SPURS.forEach(({ at, points, leaves }, index) => {
    // Without light they stay small and pale.
    const well = grow(done, 0.26 + at * 0.1, 0.3);
    const place = placeOn(BRANCH, at);
    const twig = curve(points.map(([x, y]): Point => [place.x + x, place.y + y]), { parts: 6 });
    ctx.globalAlpha = 0.7;
    pen(ctx, twig, colors.bark, (t) => mix(0.016, 0.008, t));
    ctx.globalAlpha = 1;
    const end = twig.at(-1)!;
    const base = index ? 0.6 : -1.1;
    leaves.forEach(([turn, long], order) =>
      leaf(ctx, end[0], end[1], base + turn + wind(end[0], order) * 0.1, long * mix(0.5, 1, well), long * mix(0.16, 0.42, well), {
        tone: well < 0.3 ? colors.stone : order % 2 ? colors.grass : colors.grassLight,
        curl: turn > 0.5 ? 0.18 : -0.14,
      })
    );
    if (index) return;
    // The old wood blossoms too, now that it has light.
    blossom(ctx, end[0] - 0.05, end[1] - 0.03, 0.062, -0.5, grow(done, 0.7, 0.24), 12);
    blossom(ctx, end[0] + 0.055, end[1] - 0.045, 0.078, 0.4, grow(done, 0.62, 0.24), 5);
  });

  // What the cut was for
  const grown = grow(done, 0.29, 0.42);
  if (grown) {
    const sway = wind(0.2, 1) * 0.03;
    const bent = SHOOT.map(([x, y]): Point => {
      const up = (0.12 - y) / 0.74;
      return [x + sway * up * up, y];
    });
    LEAVES.forEach(({ at, side, long }, index) => {
      const out = grow(done, 0.32 + at * 0.37, 0.2);
      if (!out) return;
      const place = placeOn(bent, at);
      leaf(
        ctx,
        place.x,
        place.y,
        place.angle + side * mix(0.15, 0.95, out) + wind(place.x, index) * 0.09,
        long * out,
        long * 0.44,
        { tone: index % 3 === 2 ? colors.grass : colors.grassLight, open: mix(0.2, 1, out), curl: side * 0.2, veins: 5 }
      );
    });
    ctx.globalAlpha = 0.9;
    pen(ctx, upTo(bent, grown), colors.grassLight, (t) => mix(0.017, 0.007, t * grown));
    const tip = placeOn(bent, grown);
    const open = grow(done, 0.7, 0.28);
    if (open) {
      ctx.globalAlpha = 0.9 * step(open, 0, 0.2);
      const beside: Point = [tip.x - 0.1, tip.y - 0.035];
      pen(ctx, curve([[tip.x - 0.03, tip.y + 0.06], [tip.x - 0.075, tip.y + 0.02], beside], { parts: 5 }), colors.grassLight, () => 0.006);
      blossom(ctx, beside[0], beside[1], 0.05 * open, -0.5, open * 0.28, 8);
      blossom(ctx, tip.x + 0.02, tip.y - 0.02, 0.135 * mix(0.4, 1, open), 0.45 + sway, open, 3);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // It comes out of the page itself, as if from a tree further away.
  const side = ctx.createLinearGradient(-1, 0, -0.45, 0);
  side.addColorStop(0, `${colors.ink}00`);
  side.addColorStop(1, colors.ink);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = side;
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  ctx.globalCompositeOperation = 'source-over';
};

/** An overgrown branch. What is dry and in the way is cut, and in the light it blossoms again. */
export const pruning: Scene = { ms: 8800, draw };
