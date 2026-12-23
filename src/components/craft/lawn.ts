import { between, createRandom } from '@/components/meadow/random';
import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { type Frame, type Scene, smooth, step } from './scene';

const colors = tokens.color.craft;
const TAU = Math.PI * 2;

const topAt = (x: number) => 0.12 - 0.025 * Math.cos(x * 1.4) + 0.006 * Math.sin(x * 11);

const across = Array.from({ length: 61 }, (_, index) => -1 + index / 30);

const BLADES = (() => {
  const random = createRandom(15);
  return Array.from({ length: 330 }, (_, index) => {
    const x = -1 + (index / 330) * 2 + between(random, -0.008, 0.008);
    return {
      x,
      high: between(random, 0.11, 0.21),
      lean: between(random, -0.3, 0.3),
      tone: [colors.grassDeep, colors.grass, colors.grassLight, colors.grass][index % 4]!,
      phase: x * 5 + random(),
      late: random() * 0.14,
    };
  });
})();

const ROOTS = (() => {
  const random = createRandom(27);
  return Array.from({ length: 74 }, (_, index) => {
    const x = -0.98 + (index / 74) * 1.96 + between(random, -0.01, 0.01);
    const long = between(random, 0.12, 0.34);
    const bend = between(random, -0.05, 0.05);
    const points: Point[] = Array.from({ length: 9 }, (_, part) => {
      const share = part / 8;
      return [x + bend * share + 0.011 * Math.sin(share * 9 + index), topAt(x) + long * share];
    });
    return { x, points };
  });
})();

const PEBBLES = (() => {
  const random = createRandom(33);
  return Array.from({ length: 34 }, () => {
    const isDeep = random() < 0.7;
    const x = between(random, -0.95, 0.95);
    return {
      x,
      y: isDeep ? between(random, 0.4, 0.68) : between(random, 0.2, 0.4),
      size: isDeep ? between(random, 0.01, 0.026) : between(random, 0.006, 0.013),
      flat: between(random, 0.6, 0.85),
      turn: between(random, -0.5, 0.5),
      tone: isDeep ? (random() < 0.5 ? colors.stone : colors.subsoil) : colors.soilLight,
    };
  });
})();

const DAISIES = [-0.38, 0.16, 0.47] as const;

/** Where the green has got to, from the left to the right. */
const startOf = (x: number) => ((x + 1) / 2) * 0.42;

const ground = ({ ctx, shape, oval }: Frame) => {
  const earth = ctx.createLinearGradient(0, 0.1, 0, 0.8);
  earth.addColorStop(0, colors.soil);
  earth.addColorStop(0.5, colors.soilLight);
  earth.addColorStop(1, colors.subsoil);
  ctx.fillStyle = colors.hillFar;
  ctx.beginPath();
  ctx.moveTo(-1, 0.1);
  ctx.quadraticCurveTo(-0.1, -0.16, 1, 0.06);
  ctx.lineTo(1, 0.4);
  ctx.lineTo(-1, 0.4);
  ctx.fill();
  shape([...across.map((x) => [x, topAt(x)] as const), [1, 1], [-1, 1]], colors.soil);
  ctx.fillStyle = earth;
  ctx.fill();
  for (const { x, y, size, flat, turn, tone } of PEBBLES) oval(x, y, size, size * flat, tone, turn);
};

const work = ({ ctx, done, line, oval, wind }: Frame) => {
  // Thinner towards the sides, where the ground ends
  const edge = (x: number) => smooth((1 - Math.abs(x)) / 0.4);

  for (const { x, points } of ROOTS) {
    const grown = smooth(step(done, startOf(x), 0.5));
    if (!grown) continue;
    ctx.globalAlpha = 0.5 * edge(x);
    const reached = grown * (points.length - 1);
    const whole = Math.floor(reached);
    const [from, to] = [points[whole]!, points[Math.min(points.length - 1, whole + 1)]!];
    const part = reached - whole;
    line([...points.slice(0, whole + 1), [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]], colors.sand, 0.0045);
  }

  for (const { x, high, lean, tone, phase, late } of BLADES) {
    const grown = smooth(step(done, startOf(x) + late, 0.4));
    if (!grown) continue;
    ctx.globalAlpha = edge(x);
    const y = topAt(x) + 0.008;
    const tall = high * grown;
    const tip = x + (lean * 0.4 + wind(x, phase) * 0.16) * tall;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.moveTo(x - 0.0065, y);
    ctx.quadraticCurveTo(x - 0.004, y - tall * 0.6, tip, y - tall);
    ctx.quadraticCurveTo(x + 0.008, y - tall * 0.5, x + 0.0065, y);
    ctx.fill();
  }

  DAISIES.forEach((x, index) => {
    const grown = smooth(step(done, 0.62 + index * 0.05, 0.22));
    if (!grown) return;
    ctx.globalAlpha = 1;
    const high = [0.31, 0.26, 0.33][index]! * grown;
    const tip = x + wind(x, index) * 0.02;
    const y = topAt(x) - high;
    line([[x, topAt(x)], [tip, y]], colors.grassLight, 0.006);
    for (let petal = 0; petal < 11; petal += 1) {
      const angle = (petal / 11) * TAU;
      oval(tip + Math.cos(angle) * 0.02 * grown, y + Math.sin(angle) * 0.014 * grown, 0.013 * grown, 0.0055 * grown, colors.blossom, angle);
    }
    oval(tip, y, 0.01 * grown, 0.008 * grown, colors.gold);
  });
  ctx.globalAlpha = 1;
};

/** A cut through the ground: the green comes up and the roots go down. */
export const lawn: Scene = { ms: 6500, ground, fade: { from: 0.12, to: 0.7 }, work };
