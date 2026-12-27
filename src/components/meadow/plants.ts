import { clamp, easeOut } from '@/drawing/ease';
import { between, pick, type Random } from '@/drawing/random';

import type { Sprite, Sprites } from './sprites';

/**
 * Plants for the meadow. Each is a stem with a curve plus whatever it carries. A stem is an
 * exact quadratic Bézier (x is quadratic in `s`, y linear), so bending it in the wind,
 * cutting it off while it grows and finding a point on it are all a line of arithmetic.
 */
export type PlantKind = 'blade' | 'oat' | 'cattail' | 'daisy' | 'umbel' | 'spire' | 'poppy' | 'fern';

type Leaf = { at: number; side: 1 | -1; length: number };

export type Plant = {
  kind: PlantKind;
  x: number;
  base: number;
  height: number;
  /** Straight slant and curve, as a share of the height. */
  lean: number;
  curl: number;
  /** Blade width, or flower head width. */
  size: number;
  /** Index into the layer's stem tones. */
  tone: number;
  /** How much the wind moves it. */
  flex: number;
  phase: number;
  leaves: Leaf[];
  sprite?: Sprite;
  headTurn: number;
  /** Growth: start and length in ms. */
  start: number;
  duration: number;
  /** Extra bend from the pointer brushing past; a damped spring. */
  push: number;
  pushSpeed: number;
};

export type LayerColors = {
  /** Two or three stem and leaf tones. */
  stems: string[];
  /** Flower colours; leave out for a pure silhouette. */
  spire: string;
};

const makeLeaves = (random: Random, count: number, length: number, from = 0.12, to = 0.6): Leaf[] =>
  Array.from({ length: count }, (_, index) => ({
    at: from + ((to - from) * (index + random() * 0.6)) / count,
    side: (index % 2 ? 1 : -1) as 1 | -1,
    length: length * between(random, 0.7, 1.15) * (1 - (index / count) * 0.45),
  }));

type PlantInput = {
  kind: PlantKind;
  x: number;
  base: number;
  height: number;
  random: Random;
  sprites: Sprites;
  tones: number;
  start: number;
};

export const createPlant = ({ kind, x, base, height, random, sprites, tones, start }: PlantInput): Plant => {
  const plant: Plant = {
    kind,
    x,
    base,
    height,
    lean: between(random, -0.07, 0.07),
    curl: between(random, -0.09, 0.12),
    size: 2,
    tone: Math.floor(random() * tones),
    flex: 1,
    phase: random() * Math.PI * 2,
    leaves: [],
    headTurn: between(random, -0.2, 0.2),
    start,
    duration: between(random, 1700, 2700),
    push: 0,
    pushSpeed: 0,
  };

  switch (kind) {
    case 'blade':
      plant.lean = between(random, -0.16, 0.16);
      plant.curl = between(random, -0.32, 0.36);
      plant.size = between(random, 2.4, 5) * Math.min(1.3, 0.7 + height / 300);
      plant.flex = between(random, 0.9, 1.3);
      break;
    case 'oat':
      plant.curl = between(random, 0.05, 0.24) * (random() < 0.35 ? -1 : 1);
      plant.leaves = makeLeaves(random, 2, height * 0.24, 0.08, 0.4);
      plant.flex = 1.15;
      break;
    case 'cattail':
      plant.leaves = makeLeaves(random, 2, height * 0.26, 0.08, 0.4);
      plant.size = Math.min(5.5, 2.4 + height * 0.011);
      break;
    case 'daisy':
      plant.leaves = makeLeaves(random, 4, 17, 0.1, 0.55);
      plant.size = between(random, 32, 46);
      plant.sprite = pick(random, sprites.daisies);
      plant.flex = 0.85;
      break;
    case 'umbel':
      plant.leaves = makeLeaves(random, 3, 36, 0.12, 0.55);
      plant.size = between(random, 66, 104);
      plant.sprite = pick(random, sprites.umbels);
      plant.flex = 0.7;
      plant.headTurn = between(random, -0.1, 0.1);
      break;
    case 'spire':
      plant.leaves = makeLeaves(random, 5, 24, 0.1, 0.5);
      plant.size = Math.min(5.4, 2.4 + height * 0.012);
      plant.flex = 0.6;
      break;
    case 'poppy':
      plant.leaves = makeLeaves(random, 3, 22, 0.06, 0.4);
      plant.size = between(random, 26, 36);
      plant.sprite = sprites.poppy;
      break;
    case 'fern':
      plant.lean = between(random, -0.3, 0.3);
      plant.curl = plant.lean * 1.6 + between(random, -0.08, 0.08);
      plant.flex = 0.55;
      break;
  }

  return plant;
};

/** How far above its foot a grown plant reaches, flower head included. The wind only moves it sideways. */
export const reachOf = ({ height, size, sprite }: Plant, scale: number) =>
  height + (sprite ? (size * scale * sprite.rise) / sprite.width : 0);

/** The shortest and the tallest a visitor's flower gets, as shares of the meadow around it. */
const LOWEST = 0.6;
const HIGHEST = 1.35;
/** How much of its height is chance; the rest is where it was pressed. */
const CHANCE = 0.5;
/** Px of stem under even the lowest flower head. */
const SHORTEST_STEM = 26;

type Place = {
  /** How high the finger was, how high the meadow stands there, and its tallest flower. Px above the foot. */
  pressed: number;
  around: number;
  tallest: number;
  scale: number;
  random: Random;
};

/**
 * Gives a visitor's flower its height, flower head included: a little below its neighbours to a little
 * above them, never above the tallest of the meadow. A press higher up gives a taller flower, chance
 * does the rest, so many presses in the sky don't end in a row.
 */
export const settleHeight = (plant: Plant, { pressed, around, tallest, scale, random }: Place) => {
  const highest = Math.min(around * HIGHEST, tallest);
  const lowest = Math.min(around * LOWEST, highest);
  const aim = clamp((pressed - lowest) / (highest - lowest || 1));
  const share = aim * (1 - CHANCE) + random() * CHANCE;
  const head = reachOf(plant, scale) - plant.height;
  plant.height = Math.max(SHORTEST_STEM, lowest + (highest - lowest) * share - head);
};

/** How far the plant has grown, 0 to 1. */
export const growthAt = (plant: Plant, elapsed: number) =>
  easeOut((elapsed - plant.start) / plant.duration);

type Pose = { plant: Plant; bend: number; growth: number };

const pointAt = ({ plant, bend }: Pose, s: number): [number, number] => [
  plant.x + plant.height * (plant.lean * s + bend * s * s),
  plant.base - plant.height * s,
];

/** Direction of the stem at `s`, in radians from upright. */
const angleAt = ({ plant, bend }: Pose, s: number) => Math.atan(plant.lean + 2 * bend * s);

/** Adds the stem from the ground up to `to` onto the current path. */
const traceStem = (ctx: CanvasRenderingContext2D, pose: Pose, to: number, from = 0) => {
  const [startX, startY] = pointAt(pose, from);
  const [endX, endY] = pointAt(pose, to);
  const slope = pose.plant.lean + 2 * pose.bend * from;
  const half = (to - from) / 2;
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(startX + pose.plant.height * slope * half, startY - pose.plant.height * half, endX, endY);
};

/** Adds a pointed leaf onto the current path. */
const traceLeaf = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, width: number) => {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const midX = x + sin * length * 0.45;
  const midY = y - cos * length * 0.45;
  const tipX = x + sin * length;
  const tipY = y - cos * length + length * 0.08;
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(midX - cos * width, midY - sin * width, tipX, tipY);
  ctx.quadraticCurveTo(midX + cos * width, midY + sin * width, x, y);
};

/** Everything of the plant that is filled in its stem tone. */
const traceFoliage = (ctx: CanvasRenderingContext2D, pose: Pose) => {
  const { plant, growth } = pose;

  if (plant.kind === 'blade') {
    const [tipX, tipY] = pointAt(pose, growth);
    const half = plant.size / 2;
    const midX = plant.x + (plant.height * plant.lean * growth) / 2;
    const midY = plant.base - (plant.height * growth) / 2;
    ctx.moveTo(plant.x - half, plant.base);
    ctx.quadraticCurveTo(midX - half * 0.9, midY, tipX, tipY);
    ctx.quadraticCurveTo(midX + half * 0.9, midY, plant.x + half, plant.base);
    return;
  }

  for (const leaf of plant.leaves) {
    const open = clamp((growth - leaf.at) / 0.3);
    if (open > 0) {
      const [x, y] = pointAt(pose, leaf.at);
      const angle = angleAt(pose, leaf.at) + leaf.side * (0.5 + 0.35 * open);
      traceLeaf(ctx, x, y, angle, leaf.length * open, Math.min(6, leaf.length * 0.12));
    }
  }

  if (plant.kind === 'oat') {
    // Drooping seeds on hair-thin branches along the top of the stem.
    const count = Math.max(8, Math.min(16, Math.round(plant.height / 18)));
    for (let index = 0; index < count; index += 1) {
      const rank = index / (count - 1);
      const s = 0.58 + rank * 0.42;
      const open = clamp((growth - s * 0.92) / 0.08);
      if (open > 0) {
        const [x, y] = pointAt(pose, s);
        const side = index % 2 ? 1 : -1;
        const reach = (1 - rank) * plant.height * 0.07 + 3;
        const drop = reach * 0.35;
        const swing = pose.bend * 14;
        const seedX = x + side * reach * open + swing;
        const seedY = y + drop * open - reach * 0.4;
        const length = 9.5 * open;
        ctx.moveTo(seedX, seedY);
        ctx.quadraticCurveTo(seedX + side * 3.4 + 1.6, seedY + length * 0.5, seedX + side * 1.6, seedY + length);
        ctx.quadraticCurveTo(seedX - 2.2, seedY + length * 0.5, seedX, seedY);
      }
    }
  }

  if (plant.kind === 'fern') {
    const pairs = 22;
    for (let index = 0; index < pairs; index += 1) {
      const s = 0.12 + (index / pairs) * 0.86;
      const open = clamp((growth - s) / 0.16);
      if (open > 0) {
        const [x, y] = pointAt(pose, s);
        const angle = angleAt(pose, s);
        const length = plant.height * 0.3 * Math.sin(Math.PI * (0.14 + (index / pairs) * 0.86)) ** 0.8 * open;
        traceLeaf(ctx, x, y, angle + 1.12, length, length * 0.13);
        traceLeaf(ctx, x, y, angle - 1.12, length, length * 0.13);
      }
    }
  }
};

const traceThinBranches = (ctx: CanvasRenderingContext2D, pose: Pose) => {
  const { plant, growth } = pose;
  if (plant.kind !== 'oat') return;

  const count = Math.max(8, Math.min(16, Math.round(plant.height / 18)));
  for (let index = 0; index < count; index += 1) {
    const rank = index / (count - 1);
    const s = 0.58 + rank * 0.42;
    if (growth >= s) {
      const [x, y] = pointAt(pose, s);
      const side = index % 2 ? 1 : -1;
      const reach = (1 - rank) * plant.height * 0.07 + 3;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + side * reach * 0.6, y - reach * 0.75, x + side * reach + pose.bend * 14, y - reach * 0.05);
    }
  }
};

const drawHead = (ctx: CanvasRenderingContext2D, pose: Pose, scale: number) => {
  const { plant, growth } = pose;
  const { sprite } = plant;
  if (!sprite) return;

  const open = easeOut((growth - 0.72) / 0.28);
  if (open <= 0) return;

  const [x, y] = pointAt(pose, growth);
  const size = ((plant.size * scale) / sprite.width) * open;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleAt(pose, growth) * 0.8 + plant.headTurn);
  ctx.scale(size, size);
  ctx.drawImage(sprite.image, -sprite.anchorX, -sprite.anchorY, sprite.width, sprite.height);
  ctx.restore();
};

const traceSpire = (ctx: CanvasRenderingContext2D, pose: Pose, scale: number) => {
  const { plant, growth } = pose;
  const florets = 39;
  for (let index = 0; index < florets; index += 1) {
    const rank = index / (florets - 1);
    const s = 0.54 + rank * 0.46;
    const open = clamp((growth - s * 0.94) / 0.06);
    if (open > 0) {
      const [x, y] = pointAt(pose, s);
      const radius = plant.size * scale * (1 - rank * 0.72) * open;
      const side = [-1, 0.1, 1][index % 3]!;
      const floretX = x + side * radius * 1.15;
      ctx.moveTo(floretX + radius, y);
      ctx.ellipse(floretX, y, radius, radius * 0.6, side * -0.5, 0, Math.PI * 2);
    }
  }
};

export type DrawOptions = {
  colors: LayerColors;
  /** Stem thickness in px. */
  stroke: number;
  /** Scales flower heads and seeds with the scene. */
  scale: number;
};

/**
 * Draws one depth layer. Shapes that share a colour are collected into a single path, so
 * a few hundred plants cost a handful of fills.
 */
export const drawPlants = (
  ctx: CanvasRenderingContext2D,
  poses: Pose[],
  { colors, stroke, scale }: DrawOptions
) => {
  ctx.lineCap = 'round';

  colors.stems.forEach((tone, index) => {
    const group = poses.filter(({ plant }) => plant.tone === index);

    ctx.strokeStyle = tone;
    ctx.fillStyle = tone;

    ctx.lineWidth = stroke * 0.5;
    ctx.beginPath();
    for (const pose of group) traceThinBranches(ctx, pose);
    ctx.stroke();

    ctx.lineWidth = stroke;
    ctx.beginPath();
    for (const pose of group) {
      if (pose.plant.kind !== 'blade') traceStem(ctx, pose, pose.growth);
    }
    ctx.stroke();

    ctx.beginPath();
    for (const pose of group) traceFoliage(ctx, pose);
    ctx.fill();

    for (const pose of group) {
      if (pose.plant.kind === 'cattail' && pose.growth > 0.76) {
        ctx.lineWidth = Math.max(stroke, pose.plant.size * scale * clamp((pose.growth - 0.76) / 0.2));
        ctx.beginPath();
        // The stem runs on past the head as a thin tip.
        traceStem(ctx, pose, Math.min(pose.growth, 0.91), 0.76);
        ctx.stroke();
      }
    }
  });

  ctx.fillStyle = colors.spire;
  ctx.beginPath();
  for (const pose of poses) {
    if (pose.plant.kind === 'spire') traceSpire(ctx, pose, scale);
  }
  ctx.fill();

  for (const pose of poses) drawHead(ctx, pose, scale);
};

export type { Pose };
