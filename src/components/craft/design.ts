import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import { curve } from '@/drawing/curve';
import { clamp, mix, smooth, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import { house } from './house';
import { dryTuft, FINE, groundLine, haze, pen, placeOn, roundish, upTo, wash } from './ink';
import { type Frame, grow, type Scene, step } from './scene';

const colors = tokens.color.craft;

const GROUND = 0.62;
/** How many times the trunk divides. */
const DEPTH = 6;
const CROWN = { x: 0.02, y: -0.24, wide: 0.7, high: 0.52 };

/** `from`: how far it is from the ground along the wood, `long`: its own length. */
type Limb = { points: Point[]; thick: number; end: number; from: number; long: number };

/** How far a place is from the middle of the crown: 1 is at its edge. */
const farOut = (x: number, y: number) => Math.hypot((x - CROWN.x) / CROWN.wide, (y - CROWN.y) / CROWN.high);

/** The tree on paper: a trunk that divides until the twigs come near the outline. */
const { limbs, tips } = (() => {
  const random = createRandom(29);
  const grown: Limb[] = [];
  const ends: Point[] = [];
  const branch = (x: number, y: number, angle: number, wish: number, thick: number, depth: number, from = 0) => {
    // Near the edge of the crown the twigs get shorter, so none ends in nothing
    const room = depth < DEPTH - 2 ? Math.max(0.3, Math.min(1, (1.08 - farOut(x, y)) * 3)) : 1;
    const long = wish * room;
    const bend = between(random, -0.3, 0.3);
    const at = (share: number): Point => [
      x + Math.cos(angle + bend * share) * long * share,
      y + Math.sin(angle + bend * share) * long * share,
    ];
    const [tipX, tipY] = at(1);
    if (depth < DEPTH && farOut(tipX, tipY) > 0.99) return;
    const end = thick * (depth ? 0.7 : 0.4);
    grown.push({ points: curve([[x, y], at(0.5), at(1)], { parts: 6 }), thick, end, from, long });
    if (depth < 4) ends.push([tipX, tipY]);
    if (!depth) return;
    const count = depth === DEPTH ? 4 : random() < 0.3 ? 3 : 2;
    for (let index = 0; index < count; index += 1) {
      const place = index - (count - 1) / 2;
      const spread = place * (depth === DEPTH ? 0.62 : between(random, 0.6, 0.95));
      branch(tipX, tipY, angle + bend * 0.6 + spread, wish * (depth === DEPTH ? 0.8 : between(random, 0.7, 0.86)), end * 0.84, depth - 1, from + long);
    }
  };
  branch(0.02, GROUND, -Math.PI / 2, 0.36, 0.056, DEPTH);
  return { limbs: grown, tips: ends };
})();

/** The outline of the crown, in small loops, as one draws a tree while talking about it. */
const outline = (seed: number, size: number) => {
  const random = createRandom(seed);
  const shift = random() * TAU;
  // Starts and ends beside the trunk
  const [from, whole] = [Math.PI / 2 + 0.3, TAU - 0.55];
  const loops = Array.from({ length: 27 }, () => between(random, 0.5, 1.6));
  const long = loops.reduce((sum, loop) => sum + loop, 0);
  let begun = 0;
  return loops.flatMap((loop) => {
    const [start, share] = [from + (begun / long) * whole, (loop / long) * whole];
    begun += loop;
    return Array.from({ length: 16 }, (_, index): Point => {
      const t = index / 16;
      const angle = start + share * t;
      const far = size * (0.985 + 0.04 * loop * Math.sin(Math.PI * t) ** 0.75 + 0.03 * Math.sin(angle * 2 + shift) + 0.02 * Math.sin(angle * 5 + shift));
      return [CROWN.x + Math.cos(angle) * CROWN.wide * far, CROWN.y + Math.sin(angle) * CROWN.high * far];
    });
  });
};
const OUTLINES = [outline(4, 1), outline(9, 0.985)];

/** How much of the time the pencil needs for a stretch of wood as long as half the drawing: the same everywhere, so nothing hurries. */
const PENCIL = 0.23;

/** Where colour has come to: the right side is already a tree, the left is still a thought. */
const realAt = (x: number) => smooth((x + 0.4) / 0.62);
/** When it gets there. */
const arrivesAt = (x: number) => 0.32 + (1 - (x + 0.7) / 1.4) * 0.34;

const lightAt = (x: number, y: number) => (x - CROWN.x) * 0.75 - (y - CROWN.y) * 1.15;

/** The first washes: large, wet and pale, one over the other. */
const BLOTS = (() => {
  const random = createRandom(18);
  return tips
    .filter(([x, y], index) => index % 5 === 0 && farOut(x, y) < 0.88)
    .map(([x, y]) => {
      const size = between(random, 0.075, 0.15);
      return {
        points: roundish(random, 0.2).map(([px, py]): Point => [x + px * size, y + py * size * 0.8]),
        tone: lightAt(x, y) > 0.05 ? colors.grassFar : colors.grassLight,
        strength: 0.2 * realAt(x),
        from: arrivesAt(x) - 0.08,
      };
    })
    .filter(({ strength }) => strength > 0.01);
})();

const LEAVES = (() => {
  const random = createRandom(12);
  return Array.from({ length: 2600 }, () => {
    const [tipX, tipY] = tips[Math.floor(random() * tips.length)]!;
    const [angle, far] = [random() * TAU, Math.sqrt(random()) * 0.1];
    const x = tipX + Math.cos(angle) * far;
    const y = tipY + Math.sin(angle) * far;
    const light = lightAt(x, y) + between(random, -0.42, 0.42);
    return {
      x,
      y,
      size: between(random, 0.009, 0.02),
      turn: between(random, -1.2, 1.2),
      tone: light > 0.42 ? colors.grassFar : light > 0.02 ? colors.grassLight : light > -0.4 ? colors.grass : colors.grassDeep,
      strength: between(random, 0.35, 0.75),
      isThere: random() < realAt(x) && farOut(x, y) < 1.02,
      // Most come with the colour, some take their time
      from: arrivesAt(x) + random() ** 2 * 0.24,
    };
  }).filter(({ isThere }) => isThere);
})();

/** What stands there before anyone has thought about it: a thin young tree at a stake. */
const SAPLING = curve([[0.02, GROUND], [0.03, 0.46], [0.012, 0.3], [0.035, 0.14]], { parts: 6 });
const drawSapling = (ctx: CanvasRenderingContext2D, there: number) => {
  if (!there) return;
  const random = createRandom(3);
  ctx.globalAlpha = 0.6 * there;
  pen(ctx, [[0.062, GROUND], [0.06, 0.34]], colors.stoneShade, () => 0.012);
  pen(ctx, SAPLING, colors.bark, (t) => mix(0.013, 0.005, t));
  for (let index = 0; index < 22; index += 1) {
    const { x, y } = placeOn(SAPLING, between(random, 0.5, 1));
    const [side, up] = [between(random, -0.085, 0.085), between(random, -0.05, 0.03)];
    ctx.globalAlpha = 0.35 * there;
    pen(ctx, [[x, y], [x + side, y + up]], colors.ink, () => FINE * 0.5);
    ctx.globalAlpha = 0.65 * there;
    ctx.fillStyle = index % 3 ? colors.grassFar : colors.stone;
    ctx.beginPath();
    ctx.ellipse(x + side, y + up, 0.016, 0.009, between(random, -1, 1), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/** What will grow along the ground: first a few lines on the plan, then in colour. */
const BORDER = (() => {
  const random = createRandom(51);
  return Array.from({ length: 17 }, (_, index) => {
    const x = -0.2 + index * 0.066 + between(random, -0.02, 0.02);
    return { x, high: between(random, 0.07, 0.17) * (1 - clamp((x - 0.6) / 0.6)), seed: 70 + index, flower: [colors.blossom, colors.lupin, colors.petal][index % 3]! };
  }).filter(({ x }) => Math.abs(x - 0.02) > 0.07);
})();
const drawBorder = (ctx: CanvasRenderingContext2D, done: number) => {
  for (const { x, high, seed, flower } of BORDER) {
    const drawn = grow(done, 0.14 + (x + 0.2) * 0.1, 0.16);
    if (!drawn) continue;
    const real = realAt(x + 0.15) * grow(done, arrivesAt(x) + 0.06, 0.16);
    const random = createRandom(seed);
    for (let index = 0; index < 9; index += 1) {
      const lean = between(random, -1, 1);
      const tall = high * between(random, 0.6, 1) * drawn;
      const tip: Point = [x + lean * tall * 0.6, GROUND - tall];
      const blade = curve([[x + lean * 0.012, GROUND], [x + lean * tall * 0.2, GROUND - tall * 0.6], tip], { parts: 5 });
      ctx.globalAlpha = 0.45 * (1 - real);
      pen(ctx, blade, colors.ink, () => FINE * 0.55);
      ctx.globalAlpha = 0.75 * real;
      pen(ctx, blade, index % 2 ? colors.grass : colors.grassLight, (t) => 0.009 * (1 - t * 0.7));
      if (index % 3) continue;
      ctx.globalAlpha = 0.9 * real;
      ctx.fillStyle = flower;
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], 0.013, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

const draw = ({ ctx, done }: Frame) => {
  // The place as it is: a house, a tired lawn and one thin tree.
  const was = 1 - grow(done, 0.26, 0.3);
  haze(ctx, 0.1, GROUND + 0.02, 0.85, 0.07, colors.stone, 0.4 * was);
  house(ctx, -0.55, GROUND, 0.5);
  groundLine(ctx, GROUND, 1);
  if (was) {
    const random = createRandom(8);
    for (const x of [-0.17, 0.2, 0.33, 0.52, 0.72]) dryTuft(ctx, random, x, GROUND, 0.055, was, 5);
  }
  drawSapling(ctx, 1 - grow(done, 0.16, 0.2));

  // What a planner notes beside a tree: its middle, its height, the round it will need one day.
  const notes = grow(done, 0, 0.18);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = FINE * 0.7;
  if (notes) {
    ctx.globalAlpha = 0.3;
    ctx.setLineDash([0.03, 0.014, 0.004, 0.014]);
    ctx.beginPath();
    ctx.moveTo(0.02, GROUND + 0.1);
    ctx.lineTo(0.02, GROUND + 0.1 - 1.56 * notes);
    ctx.stroke();
    ctx.setLineDash([0.012, 0.014]);
    ctx.beginPath();
    ctx.ellipse(CROWN.x, GROUND + 0.006, CROWN.wide, 0.1, 0, Math.PI, Math.PI + TAU * notes);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    const top = mix(GROUND, CROWN.y - CROWN.high, notes);
    ctx.moveTo(-0.9, GROUND);
    ctx.lineTo(-0.9, top);
    for (const y of [GROUND, top]) {
      ctx.moveTo(-0.922, y + 0.022);
      ctx.lineTo(-0.878, y - 0.022);
    }
    ctx.stroke();
  }

  // The colour comes in from the right, first as a breath, then leaf by leaf.
  const breath = grow(done, 0.26, 0.4);
  if (breath) {
    haze(ctx, 0.3, GROUND + 0.02, 0.6, 0.09, colors.grass, 0.3 * breath);
  }

  for (const { points, tone, strength, from } of BLOTS) {
    const there = smooth(step(done, from, 0.16));
    if (there) wash(ctx, points, tone, strength * there, 0.5);
  }

  for (const { points, thick, end, from, long } of limbs) {
    const drawn = step(done, 0.01 + from * PENCIL, long * PENCIL);
    if (!drawn) continue;
    const real = realAt(points[0]![0]) * grow(done, 0.3, 0.3);
    const shown = upTo(points, drawn);
    ctx.globalAlpha = 0.5 + 0.25 * real;
    if (thick > 0.012) {
      // The pencil leaves the inside of a limb empty, colour fills it.
      const sides = [-1, 1].map((side) =>
        shown.map(([x, y], index): Point => [x + (side * mix(thick, end, index / Math.max(1, points.length - 1))) / 2, y])
      );
      for (const side of sides) pen(ctx, side, colors.ink, () => FINE * 0.8);
      ctx.globalAlpha = 0.6 * real;
      if (real) pen(ctx, shown, colors.bark, (t) => mix(thick, end, t));
    } else {
      pen(ctx, shown, colors.ink, (t) => Math.max(FINE * 0.5, mix(thick, end, t) * 0.5));
    }
  }

  for (const { x, y, size, turn, tone, strength, from } of LEAVES) {
    const there = step(done, from, 0.1);
    if (!there) continue;
    ctx.globalAlpha = strength * there;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.ellipse(x, y, size * (0.6 + 0.4 * there), size * 0.56, turn, 0, TAU);
    ctx.fill();
  }

  OUTLINES.forEach((points, index) => {
    const drawn = grow(done, 0.07 + index * 0.05, 0.31);
    if (!drawn) return;
    ctx.globalAlpha = index ? 0.3 : 0.6;
    // Where the tree is real it needs no outline any more.
    const real = grow(done, 0.36, 0.35);
    const ink = ctx.createLinearGradient(-0.35, 0, 0.45, 0);
    ink.addColorStop(0, colors.ink);
    ink.addColorStop(1, `${colors.ink}${Math.round(255 * mix(1, 0.12, real)).toString(16).padStart(2, '0')}`);
    pen(ctx, upTo(points, drawn), ink, (t) => FINE * (0.75 + 0.35 * Math.sin(t * 40)));
  });
  ctx.globalAlpha = 1;
  drawBorder(ctx, done);
};

/** A house on an empty plot. The garden is drawn in pencil around it, and from one side it becomes real. */
export const design: Scene = { ms: 9000, isStill: true, draw };
