import { between, createRandom } from '@/components/meadow/random';
import type { Point } from '@/components/planting/brush';
import { tokens } from '@/design-system';

import { easeOut, type Frame, type Scene, step } from './scene';

const colors = tokens.color.craft;
const TAU = Math.PI * 2;

const topAt = (x: number) => 0.12 - 0.025 * Math.cos(x * 1.4) + 0.006 * Math.sin(x * 11);
const layerAt = (x: number) => 0.56 + 0.03 * Math.sin(x * 4 + 1) + 0.012 * Math.sin(x * 13);

const across = Array.from({ length: 61 }, (_, index) => -1 + index / 30);

const BLADES = (() => {
  const random = createRandom(15);
  return Array.from({ length: 330 }, (_, index) => {
    const x = -1 + (index / 330) * 2 + between(random, -0.008, 0.008);
    return {
      x,
      high: between(random, 0.1, 0.19),
      lean: between(random, -0.3, 0.3),
      tone: [colors.grassDeep, colors.grass, colors.grassLight, colors.grass][index % 4]!,
      phase: x * 5 + random(),
      late: random() * 0.12,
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
  return Array.from({ length: 58 }, () => {
    const isDeep = random() < 0.7;
    const x = between(random, -0.95, 0.95);
    return {
      x,
      y: isDeep ? between(random, 0.64, 0.98) : between(random, 0.24, 0.5),
      size: isDeep ? between(random, 0.014, 0.044) : between(random, 0.006, 0.013),
      flat: between(random, 0.6, 0.85),
      turn: between(random, -0.5, 0.5),
      tone: isDeep ? (random() < 0.5 ? colors.stoneShade : colors.stone) : colors.soilLight,
    };
  });
})();

const DAISIES = [-0.62, -0.13, 0.2, 0.58] as const;

/** Where the green has got to, from the left to the right. */
const startOf = (x: number) => 0.12 + ((x + 1) / 2) * 0.5;

const inside = (frame: Frame) => {
  const { ctx, done, seconds, line, shape, oval, wind } = frame;

  shape([...across.map((x) => [x, topAt(x)] as const), [1, 1], [-1, 1]], colors.soil);
  shape([...across.map((x) => [x, layerAt(x)] as const), [1, 1], [-1, 1]], colors.subsoil);
  for (const { x, y, size, flat, turn, tone } of PEBBLES) oval(x, y, size, size * flat, tone, turn);

  // Someone who does half of the work
  const crawl = Math.sin(seconds * 0.5);
  ctx.lineCap = 'round';
  line(
    Array.from({ length: 13 }, (_, part) => {
      const share = part / 12;
      return [0.3 + share * (0.17 + 0.02 * crawl) + 0.05 * Math.sin(seconds * 0.07), 0.44 + 0.016 * Math.sin(share * 7 + seconds * 0.8)] as const;
    }),
    colors.blossom,
    0.02
  );

  ctx.globalAlpha = 0.62;
  for (const { x, points } of ROOTS) {
    const grown = easeOut(step(done, startOf(x), 0.36));
    if (!grown) continue;
    const reached = 1 + grown * (points.length - 1);
    line(points.slice(0, Math.max(2, Math.ceil(reached))), colors.straw, 0.0065);
  }
  ctx.globalAlpha = 1;

  // Seed on the bare soil, gone when it has sprouted
  const random = createRandom(51);
  for (let seed = 0; seed < 90; seed += 1) {
    const x = between(random, -0.98, 0.98);
    const left = 1 - step(done, startOf(x), 0.1);
    const fallen = easeOut(step(done, seed * 0.0009, 0.07));
    if (!left || !fallen) continue;
    ctx.globalAlpha = left * fallen;
    oval(x, topAt(x) - 0.006 - (1 - fallen) * 0.3, 0.011, 0.005, colors.gold, random() * TAU);
  }
  ctx.globalAlpha = 1;

  for (const { x, high, lean, tone, phase, late } of BLADES) {
    const grown = easeOut(step(done, startOf(x) + late, 0.26));
    if (!grown) continue;
    const y = topAt(x) + 0.008;
    const tall = high * grown;
    const tip = x + (lean * 0.4 + wind(x, phase) * 0.16) * tall;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.moveTo(x - 0.0075, y);
    ctx.quadraticCurveTo(x - 0.004, y - tall * 0.6, tip, y - tall);
    ctx.quadraticCurveTo(x + 0.009, y - tall * 0.5, x + 0.0075, y);
    ctx.fill();
  }

  DAISIES.forEach((x, index) => {
    const grown = easeOut(step(done, 0.76 + index * 0.05, 0.16));
    if (!grown) return;
    const high = [0.25, 0.22, 0.27, 0.23][index]! * grown;
    const tip = x + wind(x, index) * 0.02;
    const y = topAt(x) - high;
    line([[x, topAt(x)], [tip, y]], colors.grassLight, 0.008);
    for (let petal = 0; petal < 9; petal += 1) {
      const angle = (petal / 9) * TAU;
      oval(tip + Math.cos(angle) * 0.02 * grown, y + Math.sin(angle) * 0.015 * grown, 0.014 * grown, 0.0065 * grown, colors.petal, angle);
    }
    oval(tip, y, 0.011 * grown, 0.009 * grown, colors.gold);
  });
};

/** A cut through the ground: seed falls, roots go down and the green comes up. */
export const lawn: Scene = { ms: 7500, inside };
