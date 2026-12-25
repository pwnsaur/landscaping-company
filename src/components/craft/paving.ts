import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import { curve } from '@/drawing/curve';
import { clamp, mix, smooth, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import { house } from './house';
import { dryTuft, FINE, groundLine, haze, pen, roundish, upTo, wash } from './ink';
import { type Frame, grow, type Scene, step } from './scene';

const colors = tokens.color.craft;

const HORIZON = -0.36;
/** Seen from the height of the eyes, everything on the ground is this flat. */
const FLAT = 0.38;

/** Each a comfortable step from the last: x, y, half its width. */
const STEPS = [
  [-0.3, 0.6, 0.35],
  [0.17, 0.36, 0.27],
  [0.42, 0.155, 0.2],
  [0.33, 0, 0.145],
  [0.1, -0.105, 0.106],
  [-0.075, -0.178, 0.077],
  [-0.15, -0.232, 0.055],
  [-0.13, -0.273, 0.039],
  [-0.06, -0.303, 0.027],
] as const;

const STONES = (() => {
  const random = createRandom(44);
  return STEPS.map(([x, y, size], index) => {
    const outline = roundish(random, 0.06).map(([px, py]): Point => {
      // Flat stones are neither round nor square.
      const square = 1 + 0.045 * Math.cos(4 * Math.atan2(py, px) + Math.PI);
      return [px * square, py * square];
    });
    return {
      x,
      y,
      size,
      outline,
      tone: [colors.stone, colors.stoneLight, colors.stone, colors.stoneLight][index % 4]!,
      grain: Array.from({ length: 46 }, () => {
        const [angle, far] = [random() * TAU, Math.sqrt(random()) * 0.86];
        return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, size: between(random, 0.006, 0.02), much: between(random, 0.12, 0.4) };
      }),
      vein: [between(random, -0.5, 0.1), between(random, -0.3, 0.3)] as const,
    };
  });
})();

type Blade = { x: number; y: number; high: number; lean: number; tone: string; phase: number; stone: number; flower: boolean };

/** Fine grass where the stones meet the ground. */
const GRASS = (() => {
  const random = createRandom(23);
  const blades: Blade[] = [];
  STEPS.forEach(([x, y, size], stone) => {
    const clumps = stone < 5 ? 5 : 3;
    for (let clump = 0; clump < clumps; clump += 1) {
      const angle = [2.75, 0.3, 3.7, 5.7, 2.2][clump]! + between(random, -0.25, 0.25);
      const [cx, cy] = [x + Math.cos(angle) * size * 1.1, y + Math.sin(angle) * size * 1.1 * FLAT + (Math.sin(angle) > 0 ? size * 0.09 : 0)];
      const count = 6 + Math.floor(random() * 6);
      for (let index = 0; index < count; index += 1) {
        const lean = between(random, -0.75, 0.75);
        blades.push({
          x: cx + lean * size * 0.12 + between(random, -0.05, 0.05) * size,
          y: cy + between(random, -0.03, 0.03) * size,
          high: size * between(random, 0.16, 0.5) * (1 - Math.abs(lean) * 0.4),
          lean,
          tone: [colors.grass, colors.grassLight, colors.grassDeep, colors.grassFar][index % 4]!,
          phase: angle + index,
          stone,
          flower: index === 1 && clump < 2 && stone < 5,
        });
      }
    }
  });
  return blades.sort((a, b) => a.y - b.y);
})();

/** What people trod before there was a path: mud, along the same way, because that is where they walk. */
const MUD = (() => {
  const random = createRandom(9);
  const middle = curve([[-0.4, 0.8], ...STEPS.map(([x, y]): Point => [x, y]), [-0.02, HORIZON]], { parts: 8 });
  const half = curve([[0.4, 0], ...STEPS.map(([, , size]): Point => [size, 0]), [0.018, 0]], { parts: 8 });
  const uneven = middle.map(() => [between(random, 0.6, 0.95), between(random, 0.6, 0.95)] as const);
  const edge = (side: 0 | 1) =>
    curve(middle.flatMap(([x, y], index): Point[] => (index % 3 ? [] : [[x + (side ? 1 : -1) * half[index]![0] * uneven[index]![side], y]])), { parts: 4 });
  return {
    outline: [...edge(0), ...edge(1).reverse()],
    ruts: [-0.38, 0.32].map((side) => middle.map(([x, y], index): Point => [x + half[index]![0] * (side + 0.08 * Math.sin(index * 0.9)), y])),
    half,
  };
})();
const PUDDLES = [
  { x: -0.2, y: 0.52, size: 0.2, seed: 5 },
  { x: 0.33, y: 0.2, size: 0.13, seed: 15 },
  { x: 0.22, y: -0.055, size: 0.07, seed: 25 },
].map(({ seed, ...puddle }) => ({ ...puddle, outline: roundish(createRandom(seed), 0.13) }));
const TUFTS = [[-0.78, 0.5, 0.13], [-0.62, 0.22, 0.1], [0.3, 0.62, 0.14], [0.74, 0.34, 0.12], [-0.2, 0.12, 0.08], [0.66, 0.06, 0.08], [-0.42, -0.08, 0.06], [0.42, -0.16, 0.05]] as const;

const drawMud = (ctx: CanvasRenderingContext2D, done: number) => {
  // It goes the way the work goes: from your feet to the far end.
  // Even before that it has no hard end below: it goes on under your feet.
  const edge = mix(0.8, HORIZON - 0.3, step(done, 0, 0.72));
  const thereAt = (y: number) => clamp((edge - y) / 0.2);
  if (edge < HORIZON) return;
  const see = (color: string) => {
    const [from, to] = [edge - 0.22, edge];
    const shade = ctx.createLinearGradient(0, from, 0, to);
    shade.addColorStop(0, color);
    shade.addColorStop(1, `${color}00`);
    return shade;
  };
  wash(ctx, MUD.outline, see(colors.stoneShade), 0.42, 0.9);
  for (const rut of MUD.ruts) {
    ctx.globalAlpha = 0.32;
    pen(ctx, rut, see(colors.soil), (t) => MUD.half[Math.round(t * (MUD.half.length - 1))]![0] * (0.1 + 0.05 * Math.sin(t * 60)));
  }
  ctx.globalAlpha = 1;
  for (const { x, y, size, outline } of PUDDLES) {
    const there = thereAt(y);
    if (!there) continue;
    const at = (more: number) => outline.map(([px, py]): Point => [x + px * size * more, y + py * size * 0.3 * more]);
    ctx.globalAlpha = there;
    wash(ctx, at(1.12), colors.soil, 0.35, 0.6);
    wash(ctx, at(1), colors.paper, 0.85, 0);
    wash(ctx, at(1), colors.water, 0.3, 0.8);
    // The grey sky in it
    ctx.globalAlpha = 0.5 * there;
    pen(ctx, [[x - size * 0.45, y - size * 0.04], [x, y - size * 0.07], [x + size * 0.3, y - size * 0.05]], colors.petal, (t) => 0.012 * Math.sin(Math.PI * t));
    ctx.globalAlpha = 1;
  }
  const random = createRandom(77);
  for (const [x, y, size] of TUFTS) dryTuft(ctx, random, x, y, size, thereAt(y), 8);
  ctx.globalAlpha = 1;
};

const startOf = (stone: number) => 0.02 + stone * 0.07;

const drawStone = (ctx: CanvasRenderingContext2D, { x, y, size, outline, tone, grain, vein }: (typeof STONES)[number], set: number) => {
  const drawn = smooth(step(set, 0, 0.55));
  const colour = smooth(step(set, 0.3, 0.7));
  if (!drawn) return;
  ctx.save();
  // It is let down the last little bit.
  ctx.translate(x, y - (1 - colour) * size * 0.05);
  const at = (points: readonly Point[], lower = 0) => points.map(([px, py]): Point => [px * size, py * size * FLAT + lower]);

  if (colour) {
    haze(ctx, -size * 0.14, size * 0.13, size * 1.25, size * 0.5, colors.grassDeep, 0.34 * colour);
    // Its side, and the top in the light.
    wash(ctx, at(outline, size * 0.06), colors.stoneShade, 0.45 * colour, 0.6);
    ctx.globalAlpha = colour;
    ctx.fillStyle = colors.paper;
    ctx.beginPath();
    at(outline).forEach(([px, py], index) => (index ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.fill();
    ctx.save();
    ctx.clip();
    const light = ctx.createLinearGradient(size * 0.8, -size * FLAT, -size * 0.8, size * FLAT);
    light.addColorStop(0, `${tone}40`);
    light.addColorStop(0.5, `${tone}90`);
    light.addColorStop(1, tone);
    ctx.fillStyle = light;
    ctx.fillRect(-size * 1.3, -size, size * 2.6, size * 2);
    // The sky lies on them, that is why stones look cool.
    ctx.fillStyle = `${colors.water}26`;
    ctx.fillRect(-size * 1.3, -size, size * 2.6, size * 2);
    haze(ctx, -size * 0.35, size * 0.16, size * 0.8, size * 0.22, colors.stoneShade, 0.14);
    for (const spot of grain) {
      ctx.globalAlpha = colour * spot.much;
      ctx.fillStyle = colors.stoneShade;
      ctx.beginPath();
      ctx.ellipse(spot.x * size, spot.y * size * FLAT, spot.size * size, spot.size * size * 0.5, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = colour * 0.35;
    pen(
      ctx,
      Array.from({ length: 14 }, (_, index): Point => {
        const t = index / 13;
        return [(vein[0] + t * 0.8) * size, (vein[1] + 0.12 * Math.sin(t * 5) - t * 0.25) * size * FLAT];
      }),
      colors.stoneShade,
      (t) => FINE * Math.sin(Math.PI * t)
    );
    ctx.restore();
  }

  ctx.globalAlpha = 0.5;
  const closed = at(outline);
  pen(ctx, upTo([...closed, closed[0]!], drawn), colors.ink, (t) => FINE * mix(0.5, 1, Math.sin(t * Math.PI) ** 2) * Math.min(1, 0.45 + size * 2.5));
  ctx.restore();
  ctx.globalAlpha = 1;
};

const draw = ({ ctx, done, wind }: Frame) => {
  const home = grow(done, 0.7, 0.3);
  haze(ctx, 0, 0.18, 0.98, 0.56, colors.stone, 0.3 * (1 - grow(done, 0.06, 0.66)));
  const green = grow(done, 0.06, 0.66);
  haze(ctx, 0.02, 0.2, 0.98, 0.56, colors.grassFar, 0.34 * green);
  haze(ctx, 0.3, 0.02, 0.6, 0.3, colors.grassLight, 0.1 * green);
  // Light at the far end: that is where it leads.
  haze(ctx, -0.02, HORIZON - 0.03, 0.42, 0.2, colors.gold, 0.2 * grow(done, 0.7, 0.3));

  house(ctx, 0.02, HORIZON + 0.006, 0.25, home);
  groundLine(ctx, HORIZON, 1, 0.4);
  drawMud(ctx, done);

  for (let index = STONES.length - 1; index >= 0; index -= 1) drawStone(ctx, STONES[index]!, step(done, startOf(index), 0.2));

  for (const { x, y, high, lean, tone, phase, stone, flower } of GRASS) {
    const grown = grow(done, startOf(stone) + 0.14, 0.2);
    if (!grown) continue;
    const tall = high * grown;
    const tip = x + (lean * 0.7 + wind(x, phase) * 0.14) * tall;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = tone;
    ctx.beginPath();
    const thin = Math.max(0.0022, high * 0.032);
    ctx.moveTo(x - thin, y);
    ctx.quadraticCurveTo(x - thin * 0.5, y - tall * 0.6, tip, y - tall);
    ctx.quadraticCurveTo(x + thin, y - tall * 0.5, x + thin, y);
    ctx.fill();
    if (!flower) continue;
    ctx.globalAlpha = 0.85 * grown;
    ctx.fillStyle = colors.lupin;
    for (let petal = 0; petal < 4; petal += 1) {
      const angle = (petal / 4) * TAU + phase;
      const size = high * 0.05;
      ctx.beginPath();
      ctx.ellipse(tip + Math.cos(angle) * size, y - tall + Math.sin(angle) * size * 0.7, size, size * 0.7, angle, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

/** A muddy way to the house becomes a path: stone after stone, until the light comes on at its end. */
export const paving: Scene = { ms: 8400, draw };
