import { between, createRandom } from '@/components/meadow/random';

/**
 * One tree, grown once from a seed and shared by all four seasons, so it is recognisably the
 * same tree all year. Everything is measured in tree heights: the foot stands at 0,0 and the
 * top is at y = -1.
 */
export type Branch = {
  from: readonly [number, number];
  bend: readonly [number, number];
  to: readonly [number, number];
  width: number;
  /** 0 for the trunk, one more after every fork. */
  order: number;
};

export type Leaf = { x: number; y: number; size: number; angle: number; light: number };

export type Tree = { branches: Branch[]; twigs: { x: number; y: number }[] };

const FORKS = 6;
/** The crown to either side of the trunk, in tree heights. */
const HALF_WIDTH = 0.49;
const UP = -Math.PI / 2;

export const growTree = (seed: number): Tree => {
  const random = createRandom(seed);
  const branches: Branch[] = [];
  const twigs: Tree['twigs'] = [];

  const grow = (x: number, y: number, angle: number, length: number, width: number, order: number) => {
    const turn = between(random, -0.22, 0.22);
    const midX = x + Math.cos(angle) * length * 0.5;
    const midY = y + Math.sin(angle) * length * 0.5;
    const endX = midX + Math.cos(angle + turn) * length * 0.5;
    const endY = midY + Math.sin(angle + turn) * length * 0.5;
    branches.push({ from: [x, y], bend: [midX, midY], to: [endX, endY], width, order });
    if (order >= 3) twigs.push({ x: midX, y: midY });

    if (order === FORKS) {
      twigs.push({ x: endX, y: endY });
      return;
    }

    const count = order === 0 ? 4 : order < 3 ? 3 : 2;
    const spread = order === 0 ? 1.75 : between(random, 0.95, 1.3);
    for (let index = 0; index < count; index += 1) {
      const side = index / (count - 1) - 0.5;
      const next = angle + turn + side * spread + between(random, -0.14, 0.14);
      // Branches reach for the light.
      const lifted = next + (UP - next) * 0.1;
      grow(endX, endY, lifted, length * between(random, 0.66, 0.84), width * 0.62, order + 1);
    }
  };

  grow(0, 0, UP + 0.03, 0.27, 0.05, 0);

  // Whatever the seed gave: one tree height tall and as wide as the window has room for.
  const top = Math.min(...twigs.map(({ y }) => y));
  const reach = Math.max(...twigs.map(({ x }) => Math.abs(x)));
  const scale = { x: HALF_WIDTH / reach, y: -1 / top };
  const place = ([x, y]: readonly [number, number]) => [x * scale.x, y * scale.y] as const;

  return {
    branches: branches.map((branch) => ({
      ...branch,
      from: place(branch.from),
      bend: place(branch.bend),
      to: place(branch.to),
    })),
    twigs: twigs.map(({ x, y }) => ({ x: x * scale.x, y: y * scale.y })),
  };
};

type FoliageOptions = { seed: number; perTwig: number; size: readonly [number, number]; reach: number };

/** Leaves around the ends of the twigs. `light` runs from -1 in the shade to 1 in the sun. */
export const growLeaves = ({ twigs }: Tree, { seed, perTwig, size, reach }: FoliageOptions): Leaf[] => {
  const random = createRandom(seed);
  const xs = twigs.map(({ x }) => x);
  const ys = twigs.map(({ y }) => y);
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] as const;
  const half = [(Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2] as const;

  return twigs.flatMap((twig) =>
    Array.from({ length: Math.floor(perTwig + random()) }, () => {
      const turn = random() * Math.PI * 2;
      const away = Math.sqrt(random()) * reach;
      const x = twig.x + Math.cos(turn) * away;
      const y = twig.y + Math.sin(turn) * away * 0.85;
      return {
        x,
        y,
        size: between(random, ...size),
        angle: random() * Math.PI,
        // The sun stands in the upper left, as in the garden on the home page.
        light: (-(x - middle[0]) / half[0]) * 0.45 - ((y - middle[1]) / half[1]) * 0.7 + between(random, -0.45, 0.45),
      };
    })
  );
};
