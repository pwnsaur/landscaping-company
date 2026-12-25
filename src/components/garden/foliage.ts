import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';
import { between, createRandom } from '@/drawing/random';

import type { Camera } from './camera';
import { beds, shrubs, trees, type Tree } from './plot';
import { isInside } from './shapes';

const { garden } = tokens.color;

/** One round cloud of leaves. Trees and shrubs are built from a few of them, so they have real depth. */
type Puff = { x: number; y: number; z: number; radius: number; leaves: LeafKind; phase: number };

type LeafKind = 'dark' | 'light' | 'pale' | 'blossom';

/** Shaded side, middle, lit side, and single leaves that catch the light. */
const LEAVES: Record<LeafKind, readonly [string, string, string, string]> = {
  dark: [garden.shadow, garden.leafDeep, garden.leaf, garden.leafLight],
  light: [garden.leafDeep, garden.leaf, garden.leafLight, garden.leafPale],
  pale: [garden.leaf, garden.leafLight, garden.leafPale, garden.petal],
  blossom: [garden.leafDeep, garden.leaf, garden.leafLight, garden.petal],
};

const SPRITE_SIZE = 176;

/** Paints a cloud of leaves lit from the upper left. Stamping it later costs one `drawImage`. */
const paintLeaves = (kind: LeafKind, seed: number): HTMLCanvasElement => {
  const image = document.createElement('canvas');
  image.width = SPRITE_SIZE;
  image.height = SPRITE_SIZE;
  const ctx = image.getContext('2d');
  if (!ctx) return image;

  const random = createRandom(seed);
  const middle = SPRITE_SIZE / 2;
  const tones = LEAVES[kind];

  const leaf = (reach: number, size: number, tone: (light: number) => string) => {
    const angle = random() * Math.PI * 2;
    const away = Math.sqrt(random()) * reach;
    const x = Math.cos(angle) * away;
    const y = Math.sin(angle) * away;
    ctx.fillStyle = tone(-x * 0.45 - y * 0.85);
    ctx.beginPath();
    ctx.ellipse(middle + x * middle, middle + y * middle, size, size * 0.62, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let index = 0; index < 90; index += 1) {
    leaf(0.74, between(random, 13, 20), (light) => (light > 0.1 ? tones[1] : tones[0]));
  }
  for (let index = 0; index < 330; index += 1) {
    leaf(0.92, between(random, 3.4, 7), (light) => {
      const lit = light + between(random, -0.42, 0.42);
      if (lit > (kind === 'blossom' ? 0.3 : 0.62)) return tones[3];
      if (lit > 0.12) return tones[2];
      return lit > -0.4 ? tones[1] : tones[0];
    });
  }

  return image;
};

export const createLeaves = () => ({
  dark: paintLeaves('dark', 3),
  light: paintLeaves('light', 11),
  pale: paintLeaves('pale', 17),
  blossom: paintLeaves('blossom', 29),
});

export type Leaves = ReturnType<typeof createLeaves>;

export type GrownTree = Tree & { puffs: Puff[]; phase: number };

const CROWN = { oak: { puffs: 13, from: 0.36 }, birch: { puffs: 10, from: 0.34 }, apple: { puffs: 9, from: 0.4 } };

const LEAVES_OF: Record<Tree['kind'], LeafKind> = { oak: 'dark', birch: 'light', apple: 'blossom' };

const growTree = (tree: Tree, index: number): GrownTree => {
  const random = createRandom(40 + index * 7);
  const { puffs, from } = CROWN[tree.kind];
  const low = tree.height * from;
  const middle = (low + tree.height) / 2;

  return {
    ...tree,
    phase: random() * Math.PI * 2,
    puffs: Array.from({ length: puffs }, (_, puff) => {
      // Evenly spread over a ball (golden angle), then loosened, so no side of the crown is bare.
      const up = 1 - ((puff + 0.5) / puffs) * 2;
      const angle = puff * 2.4 + between(random, -0.3, 0.3);
      const out = Math.sqrt(1 - up * up) * between(random, 0.5, 0.72);
      return {
        x: tree.at[0] + Math.cos(angle) * out * tree.crown,
        y: tree.at[1] + Math.sin(angle) * out * tree.crown,
        z: middle + up * (tree.height - low) * 0.34,
        radius: tree.crown * between(random, 0.5, 0.64),
        leaves: LEAVES_OF[tree.kind],
        phase: random() * Math.PI * 2,
      };
    }),
  };
};

export const createTrees = () => trees.map(growTree);

export const createShrubs = (): Puff[] => {
  const random = createRandom(90);
  return shrubs.map(({ at: [x, y], radius, isPale }) => ({
    x,
    y,
    z: radius * 0.72,
    radius: radius * between(random, 0.98, 1.16),
    leaves: isPale ? 'pale' : 'dark',
    phase: random() * Math.PI * 2,
  }));
};

export type FlowerKind = 'grass' | 'daisy' | 'umbel' | 'lupin' | 'poppy';

export type Flower = { x: number; y: number; height: number; head: number; kind: FlowerKind; lean: number; phase: number; start: number };

const FLOWERS: readonly (readonly [FlowerKind, number, number, number])[] = [
  // kind, share, lowest, tallest
  ['grass', 0.44, 0.5, 1.15],
  ['daisy', 0.2, 0.4, 0.75],
  ['umbel', 0.14, 0.7, 1.2],
  ['lupin', 0.13, 0.6, 1.05],
  ['poppy', 0.09, 0.45, 0.8],
];

/** Flowers per square metre of a bed. */
const DENSITY = 4.2;

/** One list per bed. `start` (0–1) spreads out when each flower comes up. */
export const createFlowers = (): Flower[][] =>
  beds.map((bed, index) => {
    const random = createRandom(200 + index);
    const xs = bed.map(([x]) => x);
    const ys = bed.map(([, y]) => y);
    const [left, right, front, back] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const flowers: Flower[] = [];

    for (let tries = (right - left) * (back - front) * DENSITY; tries > 0; tries -= 1) {
      const at: Point = [between(random, left, right), between(random, front, back)];
      if (!isInside(at, bed)) continue;
      let roll = random();
      const [kind, , low, high] = FLOWERS.find(([, share]) => (roll -= share) <= 0) ?? FLOWERS[0]!;
      flowers.push({
        x: at[0],
        y: at[1],
        height: between(random, low, high),
        head: between(random, 0.7, 1.25),
        kind,
        lean: between(random, -0.16, 0.16),
        phase: random() * Math.PI * 2,
        start: random(),
      });
    }

    return flowers.sort((a, b) => b.y - a.y);
  });

/** Stamps a cloud of leaves. `grown` 0–1 lifts it to its height and fills it out. */
export const drawPuff = (
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  leaves: Leaves,
  puff: Puff,
  grown: number,
  sway: number
) => {
  camera.at(puff.x + sway * puff.z, puff.y, puff.z * grown);
  const radius = puff.radius * camera.scale * (0.35 + 0.65 * grown);
  ctx.drawImage(leaves[puff.leaves], camera.x - radius, camera.y - radius, radius * 2, radius * 2);
};
