import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import { clamp, mix, smooth, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import { dryTuft, FINE, groundLine, haze, pen, placeOn } from './ink';
import { type Frame, grow, type Scene, step } from './scene';

const colors = tokens.color.craft;

const GROUND = 0.5;

type Blade = { x: number; high: number; lean: number; bow: number; wide: number; tone: string; phase: number; from: number; strength: number };

/** So close that you are lying in it. The far ones are pale and thin, the near ones few and tall. */
const BLADES: Blade[] = (() => {
  const random = createRandom(58);
  const far = Array.from({ length: 74 }, (_, index) => {
    const x = -0.86 + (index / 73) * 1.72 + between(random, -0.012, 0.012);
    const middle = 1 - (x / 0.95) ** 2;
    return {
      x,
      high: between(random, 0.14, 0.42) * mix(0.4, 1, middle),
      lean: between(random, -0.35, 0.35),
      bow: between(random, -0.2, 0.2),
      wide: between(random, 0.006, 0.011),
      tone: [colors.grassFar, colors.hill, colors.grassFar, colors.grassLight][index % 4]!,
      phase: x * 4 + random(),
      from: 0.04 + Math.abs(x) * 0.2 + random() * 0.1,
      strength: 0.5 * middle + 0.12,
    };
  });
  // The lawn itself: thick and even
  const middle = Array.from({ length: 44 }, (_, index) => {
    const x = -0.66 + (index / 43) * 1.32 + between(random, -0.012, 0.012);
    return {
      x,
      high: between(random, 0.34, 0.5) * mix(0.55, 1, 1 - (x / 0.8) ** 2),
      lean: between(random, -0.3, 0.3),
      bow: between(random, -0.24, 0.24),
      wide: between(random, 0.011, 0.016),
      tone: [colors.grassLight, colors.grass, colors.grassFar][index % 3]!,
      phase: x * 4 + random(),
      from: 0.08 + Math.abs(x) * 0.16 + random() * 0.1,
      strength: 0.56 * (1 - (x / 0.8) ** 4),
    };
  });
  const near = [
    [-0.5, 0.52, -0.4, -0.28, 0.019],
    [-0.33, 0.86, -0.1, -0.34, 0.024],
    [-0.24, 0.6, 0.16, 0.12, 0.018],
    [-0.12, 1.04, 0.04, 0.42, 0.027],
    [0.02, 0.72, -0.16, -0.2, 0.02],
    [0.1, 0.94, 0.12, 0.2, 0.023],
    [0.2, 0.56, 0.3, 0.3, 0.018],
    [0.31, 0.78, 0.18, 0.46, 0.022],
    [0.47, 0.46, 0.36, 0.3, 0.016],
  ].map(([x, high, lean, bow, wide], index) => ({
    x: x!,
    high: high! * 0.86,
    lean: lean!,
    bow: bow!,
    wide: wide!,
    tone: [colors.grass, colors.grassLight, colors.grassDeep][index % 3]!,
    phase: index * 1.3,
    from: 0.1 + index * 0.025,
    strength: 0.72,
  }));
  return [...far, ...middle, ...near];
})();

/** Dew: on which of the near blades, how far up, how large. */
const DROPS = [
  { blade: 1, at: 0.62, size: 0.02 },
  { blade: 3, at: 0.46, size: 0.017 },
  { blade: 5, at: 0.74, size: 0.021 },
  { blade: 7, at: 0.55, size: 0.015 },
  { blade: 2, at: 0.82, size: 0.013 },
] as const;

/** The blade whose drop runs down to the tip and lets go, and how often. */
const HOST = 3;
const EVERY_S = 15;

const drop = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, there: number, long = 1) => {
  if (there <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * there, size * there * long);
  const inside = ctx.createLinearGradient(0.3, -1, -0.3, 1);
  inside.addColorStop(0, `${colors.water}66`);
  inside.addColorStop(0.6, `${colors.water}cc`);
  inside.addColorStop(1, colors.petal);
  ctx.fillStyle = inside;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = colors.grassDeep;
  ctx.lineWidth = 0.13;
  ctx.globalAlpha = 0.5;
  ctx.stroke();
  // The morning sky in it
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.petal;
  ctx.beginPath();
  ctx.ellipse(0.32, -0.4, 0.26, 0.17, 0.7, 0, TAU);
  ctx.fill();
  ctx.restore();
};

/** Tired tufts with bare ground between them: x, how high. */
const PATCHES = [[-0.72, 0.13], [-0.6, 0.2], [-0.52, 0.16], [-0.24, 0.1], [-0.13, 0.19], [-0.05, 0.13], [0.24, 0.17], [0.31, 0.22], [0.4, 0.14], [0.66, 0.15], [0.74, 0.1]] as const;
const STONES = [[-0.38, 0.028], [0.08, 0.02], [0.14, 0.034], [0.54, 0.024]] as const;

/** The seed: where each grain comes down, and when. */
const SEEDS = (() => {
  const random = createRandom(33);
  return Array.from({ length: 46 }, () => ({ x: between(random, -0.75, 0.75), from: between(random, 0, 0.17), turn: random() * TAU, drift: between(random, -0.05, 0.09) }));
})();

const drawBefore = (ctx: CanvasRenderingContext2D, all: number) => {
  const was = 1 - grow(all, 0.2, 0.32);
  if (was) {
    haze(ctx, 0, GROUND + 0.01, 0.92, 0.1, colors.stoneShade, 0.5 * was);
    for (const [x, size] of STONES) {
      ctx.globalAlpha = 0.6 * was;
      ctx.fillStyle = colors.stone;
      ctx.beginPath();
      ctx.ellipse(x, GROUND, size, size * 0.6, 0, Math.PI, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const random = createRandom(62);
    for (const [x, size] of PATCHES) dryTuft(ctx, random, x, GROUND + 0.004, size, was, 9);
  }
  // A handful of seed
  for (const { x, from, turn, drift } of SEEDS) {
    const fall = step(all, from, 0.13);
    if (!fall || all > 0.5) continue;
    ctx.globalAlpha = 0.8 * Math.min(1, fall * 4) * (1 - step(all, 0.34, 0.14));
    ctx.fillStyle = colors.stoneShade;
    ctx.beginPath();
    ctx.ellipse(x + drift * (fall - 1), mix(-0.35, GROUND - 0.004, fall ** 1.6), 0.011, 0.0042, turn * (1 - fall) + 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

const draw = ({ ctx, done: all, after, wind }: Frame) => {
  const done = clamp((all - 0.14) / 0.86);
  haze(ctx, 0.36, -0.18, 0.62, 0.5, colors.gold, 0.18 * grow(done, 0.2, 0.6));
  haze(ctx, 0, GROUND, 0.95, 0.17, colors.grassFar, 0.6 * grow(done, 0, 0.5));
  groundLine(ctx, GROUND, 1, 0.45);
  drawBefore(ctx, all);

  // The drop on its way: it gathers, runs along the blade, hangs and falls. Then the blade is lighter.
  const round = after % EVERY_S;
  const isFalling = after > 0;
  const run = isFalling ? smooth(step(round, 2, 3.4)) : 0;
  const hang = isFalling ? step(round, 5.4, 1.3) : 0;
  const fall = isFalling ? step(round, 6.7, 0.75) : 0;
  const freed = round - 6.7;
  const weight = isFalling && freed > 0 ? -0.05 * Math.exp(-freed * 1.6) * Math.cos(freed * 9) : 0.05 * run;
  const gathered = isFalling && freed > 0 ? smooth((round - 9) / 5) : grow(done, 0.8, 0.18);

  const first = BLADES.length - 9;
  const spines: Point[][] = [];

  BLADES.forEach(({ x, high, lean, bow, wide, tone, phase, from, strength }, index) => {
    const grown = grow(done, from, 0.48);
    const near = index - first;
    if (!grown) return;
    const tall = high * grown;
    const sway = wind(x, phase) * 0.075 + (near === HOST ? weight : 0);
    const spine = Array.from({ length: 23 }, (_, part): Point => {
      const t = part / 22;
      // It rises straight and bows towards the tip.
      const side = lean * 0.35 * t + (bow + sway) * t ** 2.4;
      return [x + side * tall, GROUND + 0.004 - tall * (t - Math.abs(bow + sway) * 0.42 * t ** 3)];
    });
    if (near >= 0) spines[near] = spine;
    ctx.globalAlpha = strength;
    const up = ctx.createLinearGradient(0, GROUND, 0, GROUND - tall);
    up.addColorStop(0, near >= 0 ? tone : `${tone}66`);
    up.addColorStop(0.55, tone);
    up.addColorStop(1, `${colors.grassFar}cc`);
    pen(ctx, spine, up, (t) => wide * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))) * (1 - t ** 5));
    if (near < 0) return;
    // Its middle, and one side in the shade
    ctx.globalAlpha = 0.3;
    pen(ctx, spine.map(([px, py]): Point => [px - wide * 0.24, py]), colors.grassDeep, (t) => wide * 0.42 * (1 - t));
    ctx.globalAlpha = 0.45;
    pen(ctx, spine, colors.ink, (t) => FINE * 0.55 * (1 - t));
  });
  ctx.globalAlpha = 1;

  DROPS.forEach(({ blade, at, size }, index) => {
    const spine = spines[blade];
    if (!spine) return;
    const there = grow(done, 0.74 + index * 0.035, 0.12);
    if (blade !== HOST) {
      const place = placeOn(spine, at);
      drop(ctx, place.x, place.y, size, there);
      return;
    }
    const place = placeOn(spine, mix(at, 0.985, run));
    if (!fall) drop(ctx, place.x, place.y + size * hang * 0.9, size * mix(1, 1.12, hang), gathered, 1 + 0.35 * hang);
    else if (fall < 1) {
      ctx.globalAlpha = 1 - fall ** 4;
      drop(ctx, place.x, mix(place.y + size, GROUND, fall ** 2), size, 1, 1.25);
      ctx.globalAlpha = 1;
    } else drop(ctx, placeOn(spine, at).x, placeOn(spine, at).y, size, gathered);
  });

  // Where it fell, the ground answers once.
  const ring = clamp((freed - 0.75) / 1.6);
  if (isFalling && ring > 0 && ring < 1) {
    ctx.globalAlpha = 0.4 * (1 - ring);
    ctx.strokeStyle = colors.water;
    ctx.lineWidth = FINE;
    ctx.beginPath();
    ctx.ellipse(placeOn(spines[HOST]!, 0.985).x, GROUND, 0.12 * smooth(ring), 0.018 * smooth(ring), 0, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
};

/** Patchy, tired ground. It is sown, and becomes the grass one lies down in early in the morning. */
export const lawn: Scene = { ms: 8800, draw };
