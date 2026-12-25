import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import { curve } from '@/drawing/curve';
import { clamp, mix, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import { dryTuft, FINE, groundLine, haze, leaf, pen, placeOn, upTo, wash } from './ink';
import { type Frame, grow, type Scene, step } from './scene';

const colors = tokens.color.craft;

const GROUND = 0.62;

type Ctx = CanvasRenderingContext2D;
/** Draws what is at the end of a stem. 0,0 is the end, up is where the stem goes. */
type Head = (ctx: Ctx, open: number, seed: number) => void;

/** Petals as thin as paper: where two lie over each other the colour is deeper. */
const cosmos =
  (size: number, flat: number, tone: string): Head =>
  (ctx, open, seed) => {
    const random = createRandom(seed);
    // The green cup it comes out of
    ctx.fillStyle = colors.grass;
    ctx.globalAlpha = 0.75 * (1 - open * 0.75);
    ctx.beginPath();
    ctx.ellipse(0, 0.004, 0.015, 0.019, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(0, -size * 0.1);
    ctx.scale(size, size * mix(1, flat, open));
    ctx.globalCompositeOperation = 'multiply';
    for (let index = 0; index < 8; index += 1) {
      const whole = (index / 8) * TAU + between(random, -0.09, 0.09) + 0.2;
      // Closed, all of them point up; then each finds its place.
      const up = -Math.PI / 2 + (((whole + Math.PI / 2 + Math.PI) % TAU) - Math.PI) * mix(0.1, 1, open);
      const long = between(random, 0.9, 1.05) * mix(0.42, 1, open);
      const wide = mix(0.12, 0.36, open) * between(random, 0.9, 1.1);
      ctx.save();
      ctx.rotate(up);
      const thin = ctx.createLinearGradient(0, 0, long, 0);
      thin.addColorStop(0, `${colors.terracotta}cc`);
      thin.addColorStop(0.28, `${tone}c0`);
      thin.addColorStop(1, `${tone}78`);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = thin;
      ctx.beginPath();
      ctx.moveTo(0.05, 0);
      ctx.bezierCurveTo(long * 0.4, -wide * 0.5, long * 0.7, -wide * 1.12, long * 0.97, -wide * 0.62);
      ctx.quadraticCurveTo(long * 1.03, -wide * 0.4, long * 0.97, -wide * 0.22);
      ctx.quadraticCurveTo(long * 1.06, 0, long * 0.98, wide * 0.24);
      ctx.quadraticCurveTo(long * 1.02, wide * 0.45, long * 0.94, wide * 0.66);
      ctx.bezierCurveTo(long * 0.7, wide * 1.08, long * 0.4, wide * 0.5, 0.05, 0);
      ctx.fill();
      ctx.lineWidth = (FINE * 0.55) / size;
      ctx.strokeStyle = colors.terracotta;
      ctx.globalAlpha = 0.34;
      ctx.stroke();
      ctx.beginPath();
      for (const side of [-0.5, 0, 0.5]) {
        ctx.moveTo(0.16, 0);
        ctx.quadraticCurveTo(long * 0.55, wide * side * 0.9, long * 0.86, wide * side);
      }
      ctx.globalAlpha = 0.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let index = 0; index < 34; index += 1) {
      const [angle, far] = [random() * TAU, Math.sqrt(random()) * 0.17 * open];
      ctx.globalAlpha = 0.9 * open;
      ctx.fillStyle = index % 3 ? colors.gold : colors.terracotta;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * far, Math.sin(angle) * far - 0.02, 0.026, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

/** Queen Anne's lace: fine rays, each with a small cloud at its end. */
const lace =
  (size: number): Head =>
  (ctx, open, seed) => {
    const random = createRandom(seed);
    for (let ray = 0; ray < 17; ray += 1) {
      const side = (ray - 8) / 8;
      const angle = -Math.PI / 2 + side * 1.12 * open;
      const long = size * (1 - 0.1 * side * side) * between(random, 0.86, 1.02) * mix(0.35, 1, open);
      const [x, y] = [Math.cos(angle) * long, Math.sin(angle) * long * 0.8];
      ctx.globalAlpha = 0.5;
      pen(ctx, curve([[0, 0], [x * 0.42, y * 0.62], [x, y]], { parts: 5 }), colors.grass, () => FINE * 0.6);
      for (let dot = 0; dot < 15; dot += 1) {
        const [turn, far] = [random() * TAU, Math.sqrt(random()) * size * 0.2 * open];
        const isShade = dot < 6;
        ctx.globalAlpha = open * (isShade ? 0.5 : 0.95);
        ctx.fillStyle = isShade ? colors.hill : dot % 4 ? colors.petal : colors.lupinLight;
        ctx.beginPath();
        ctx.arc(x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.55 + (isShade ? 0.005 : -0.003), size * 0.036, 0, TAU);
        ctx.fill();
      }
    }
  };

type Stem = {
  points: Point[];
  thick: number;
  from: number;
  /** How far the wind bends it. */
  gives: number;
  tone: string;
  head?: Head;
  /** Flowers all along its upper part, from below to the tip. */
  spire?: { from: number; size: number; tone: string };
  leaves: { at: number; side: number; long: number; wide: number }[];
};

const STEMS: Stem[] = [
  {
    points: curve([[0.36, GROUND], [0.4, 0.2], [0.47, -0.2], [0.5, -0.5]]),
    thick: 0.011,
    from: 0.02,
    gives: 0.05,
    tone: colors.grass,
    head: lace(0.24),
    leaves: [{ at: 0.2, side: 1, long: 0.24, wide: 0.055 }, { at: 0.36, side: -1, long: 0.13, wide: 0.03 }],
  },
  {
    points: curve([[-0.3, GROUND], [-0.35, 0.25], [-0.43, -0.05], [-0.46, -0.4]]),
    thick: 0.009,
    from: 0.07,
    gives: 0.045,
    tone: colors.grass,
    spire: { from: 0.42, size: 0.036, tone: colors.lupin },
    leaves: [
      { at: 0.1, side: -1, long: 0.25, wide: 0.075 },
      { at: 0.2, side: 1, long: 0.2, wide: 0.06 },
      { at: 0.33, side: -1, long: 0.14, wide: 0.045 },
    ],
  },
  {
    points: curve([[-0.22, GROUND], [-0.24, 0.35], [-0.21, 0.12], [-0.2, -0.06]]),
    thick: 0.008,
    from: 0.15,
    gives: 0.035,
    tone: colors.grass,
    spire: { from: 0.45, size: 0.029, tone: colors.lupin },
    leaves: [{ at: 0.16, side: 1, long: 0.17, wide: 0.055 }],
  },
  {
    points: curve([[0.05, GROUND], [0.02, 0.3], [0.05, -0.1], [0.1, -0.44]]),
    thick: 0.01,
    from: 0.1,
    gives: 0.055,
    tone: colors.grassLight,
    head: cosmos(0.235, 0.62, colors.blossom),
    leaves: [{ at: 0.24, side: -1, long: 0.17, wide: 0.022 }, { at: 0.25, side: 1, long: 0.19, wide: 0.022 }, { at: 0.5, side: 1, long: 0.12, wide: 0.016 }],
  },
  {
    points: curve([[0.16, GROUND], [0.2, 0.42], [0.21, 0.18], [0.27, -0.0]]),
    thick: 0.008,
    from: 0.21,
    gives: 0.04,
    tone: colors.grassLight,
    head: cosmos(0.165, 0.5, colors.blossom),
    leaves: [{ at: 0.3, side: 1, long: 0.12, wide: 0.016 }, { at: 0.32, side: -1, long: 0.1, wide: 0.014 }],
  },
];

/** The boards of an old fence: left and right side, top. */
const BOARDS = (() => {
  const random = createRandom(14);
  return Array.from({ length: 13 }, (_, index) => {
    const x = -0.86 + index * 0.133;
    return { x, wide: 0.112 + between(random, -0.006, 0.006), top: 0.06 + between(random, -0.018, 0.018), lean: between(random, -0.006, 0.006), tone: between(random, 0.22, 0.42) };
  });
})();

const drawFence = (ctx: Ctx, strength: number) => {
  for (const { x, wide, top, lean, tone } of BOARDS) {
    // It goes on to both sides; here is only a piece of it.
    const seen = strength * clamp((0.95 - Math.abs(x + wide / 2)) * 2.2);
    const board: Point[] = [[x, GROUND], [x + lean, top], [x + lean + wide, top + 0.004], [x + wide, GROUND]];
    ctx.globalAlpha = seen;
    wash(ctx, board, colors.stoneShade, tone, 0);
    ctx.globalAlpha = seen * 0.5;
    pen(ctx, board, colors.ink, () => FINE * 0.6);
    ctx.globalAlpha = seen * 0.2;
    pen(ctx, curve([[x + wide * 0.4, GROUND - 0.06], [x + wide * 0.46, 0.38], [x + wide * 0.38, top + 0.05]], { parts: 6 }), colors.ink, (t) => FINE * 0.6 * Math.sin(Math.PI * t));
    ctx.fillStyle = colors.ink;
    for (const y of [0.17, 0.49]) {
      ctx.globalAlpha = seen * 0.45;
      ctx.beginPath();
      ctx.arc(x + wide / 2, y, 0.004, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

/** What comes up by itself: a few weeds that have gone dry. */
const WEEDS = [[-0.6, 0.16], [-0.4, 0.1], [-0.08, 0.13], [0.22, 0.09], [0.38, 0.18], [0.63, 0.11]] as const;
const CLODS = (() => {
  const random = createRandom(21);
  return Array.from({ length: 34 }, () => ({ x: between(random, -0.75, 0.75), y: GROUND + between(random, 0.012, 0.06), size: between(random, 0.006, 0.02) }));
})();

const draw = ({ ctx, done: all, wind }: Frame) => {
  // The strip by the fence as it was; then the ground is made ready, and only then something can grow.
  const was = 1 - grow(all, 0, 0.18);
  const ready = grow(all, 0, 0.18);
  const done = clamp((all - 0.04) / 0.96);
  drawFence(ctx, mix(1, 0.5, grow(all, 0.1, 0.5)));
  haze(ctx, 0, GROUND + 0.03, 0.85, 0.075, colors.stone, 0.75 * was);
  haze(ctx, 0, GROUND + 0.03, 0.85, 0.085, colors.soil, 0.55 * ready);
  haze(ctx, 0, GROUND + 0.02, 0.72, 0.1, colors.grass, 0.3 * grow(done, 0.2, 0.5));
  groundLine(ctx, GROUND, 1);
  for (const { x, y, size } of CLODS) {
    ctx.globalAlpha = 0.4 * clamp((0.85 - Math.abs(x)) * 3);
    ctx.fillStyle = ready > 0.5 ? colors.soil : colors.stoneShade;
    ctx.beginPath();
    ctx.ellipse(x, y, size * mix(1.2, 0.8, ready), size * 0.4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (was) {
    const random = createRandom(40);
    for (const [x, size] of WEEDS) dryTuft(ctx, random, x, GROUND + 0.01, size, was, 6);
  }

  STEMS.forEach(({ points, thick, from, gives, tone, head, spire, leaves }, index) => {
    const grown = grow(done, from, 0.38);
    if (!grown) return;
    const sway = wind(points.at(-1)![0], index * 1.7) * gives;
    // It bends more the further up, and only as far as it has grown.
    const bent = points.map(([x, y]): Point => {
      const up = (GROUND - y) / (GROUND + 0.5);
      return [x + sway * up * up * grown, y + Math.abs(sway) * 0.15 * up * up];
    });

    leaves.forEach(({ at, side, long, wide }, order) => {
      const out = grow(done, from + 0.1 + at * 0.36, 0.26);
      if (!out) return;
      const place = placeOn(bent, at);
      leaf(ctx, place.x, place.y, place.angle + side * mix(0.2, 0.72, out) + sway * 0.8, long * out, wide * mix(0.4, 1, out), {
        tone: order % 2 ? colors.grassLight : colors.grass,
        curl: side * 0.24,
        open: mix(0.3, 1, out),
        veins: wide > 0.05 ? 5 : 0,
      });
    });

    ctx.globalAlpha = 0.85;
    pen(ctx, upTo(bent, grown), tone, (t) => thick * mix(1, 0.45, t));

    if (spire) {
      const count = 17;
      const random = createRandom(index + 5);
      for (let ring = 0; ring < count; ring += 1) {
        const share = ring / (count - 1);
        const at = mix(spire.from, 1, share);
        const out = grow(done, from + 0.3 + share * 0.2, 0.2) * step(grown, at - 0.02, 0.02);
        if (!out) continue;
        const place = placeOn(bent, at);
        const size = spire.size * mix(1, 0.3, share ** 1.3) * out;
        for (const side of [-1, 1, -0.35, 0.4]) {
          const turn = side * between(random, 0.75, 1.05);
          ctx.save();
          ctx.translate(place.x, place.y);
          ctx.rotate(place.angle + turn);
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = Math.abs(side) < 1 ? colors.lupinLight : spire.tone;
          ctx.beginPath();
          ctx.ellipse(size * 0.8, 0, size, size * 0.46, 0, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.3;
          ctx.lineWidth = FINE * 0.5;
          ctx.strokeStyle = colors.ink;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (head) {
      const out = grow(done, from + 0.3, 0.36);
      const place = placeOn(bent, grown);
      ctx.save();
      ctx.translate(place.x, place.y);
      ctx.rotate(place.angle + Math.PI / 2 + sway * 1.2);
      // The bud only shows once its stem has left the ground.
      const size = mix(0.25, 1, step(grown, 0.3, 0.7)) * step(grown, 0.04, 0.16);
      ctx.scale(size, size);
      head(ctx, out, 31 + index);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });
};

/** A bare strip by an old fence. The ground is made ready, and one after another the flowers come up and open. */
export const bed: Scene = { ms: 8800, draw };
