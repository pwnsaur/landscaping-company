import { between, createRandom, type Random } from '@/components/meadow/random';

/**
 * The branch at the top of the inner pages, grown from a seed: a bough that comes in from the
 * right edge, twigs of different lengths along it and what the season puts on them. Drawn as SVG
 * in the page's HTML (`Branch`), measured in the units of its `viewBox`.
 */
export const BRANCH_SIZE = { width: 600, height: 230 } as const;

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

type Point = readonly [number, number];

/** Something growing on a twig. It unfolds from `x`, `y`; `at` says when, from 0 (first) to 1. */
export type Growth = {
  kind: 'leaf' | 'blossom' | 'berries' | 'bud';
  x: number;
  y: number;
  /** Degrees; 0 points right. */
  angle: number;
  scale: number;
  /** Which of the season's colours. */
  tone: number;
  at: number;
};

/** `length` is how much of the line is drawn: the bough is three lines, so it gets thinner towards its tip. */
export type Stem = { d: string; width: number; at: number; length: number };

export type BranchDrawing = { stems: Stem[]; growths: Growth[] };

const round = (value: number, digits = 1) => Number(value.toFixed(digits));
const write = ([x, y]: Point) => `${round(x)} ${round(y)}`;

/** The bough passes through these, from the edge of the page to its tip. */
const BOUGH: readonly Point[] = [
  [640, 76],
  [612, 66],
  [508, 42],
  [404, 50],
  [300, 60],
  [190, 98],
  [84, 128],
  [30, 154],
];

/** Where the twigs leave the bough (0 at the edge, 1 at the tip), to which side and how long they are. */
const TWIGS = [
  { t: 0.12, side: 'low', length: 58 },
  { t: 0.2, side: 'high', length: 40 },
  { t: 0.3, side: 'low', length: 84 },
  { t: 0.4, side: 'high', length: 50 },
  { t: 0.47, side: 'low', length: 66 },
  { t: 0.58, side: 'high', length: 58 },
  { t: 0.62, side: 'low', length: 92 },
  { t: 0.76, side: 'high', length: 46 },
  { t: 0.8, side: 'low', length: 52 },
  { t: 0.91, side: 'low', length: 34 },
] as const;

const DOWN = Math.PI / 2;
const SEGMENTS = BOUGH.length - 3;

/** A smooth curve through the points (Catmull–Rom). */
const along = (t: number): Point => {
  const position = Math.min(SEGMENTS - 1e-6, Math.max(0, t * SEGMENTS));
  const index = Math.floor(position);
  const u = position - index;
  const [a, b, c, d] = BOUGH.slice(index, index + 4) as [Point, Point, Point, Point];
  const mix = (axis: 0 | 1) =>
    0.5 *
    (2 * b[axis] +
      (c[axis] - a[axis]) * u +
      (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * u * u +
      (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * u ** 3);
  return [mix(0), mix(1)];
};

const headingAt = (t: number) => {
  const [x1, y1] = along(t - 0.01);
  const [x2, y2] = along(t + 0.01);
  return Math.atan2(y2 - y1, x2 - x1);
};

const boughPath = () => {
  let d = `M${write(BOUGH[1] as Point)}`;
  for (let index = 0; index < SEGMENTS; index += 1) {
    const [a, b, c, e] = BOUGH.slice(index, index + 4) as [Point, Point, Point, Point];
    d += `C${write([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${write([
      c[0] - (e[0] - b[0]) / 6,
      c[1] - (e[1] - b[1]) / 6,
    ])} ${write(c)}`;
  }
  return d;
};

type Twig = { from: Point; bend: Point; tip: Point; heading: number; tipHeading: number };

const growTwig = (random: Random, from: Point, heading: number, length: number, sag: number): Twig => {
  // The shorter way round to straight down.
  const drop = Math.atan2(Math.sin(DOWN - heading), Math.cos(DOWN - heading));
  const tipHeading = heading + drop * sag;
  const bend: Point = [from[0] + Math.cos(heading) * length * 0.5, from[1] + Math.sin(heading) * length * 0.5];
  const reach = length * between(random, 0.46, 0.56);
  const tip: Point = [bend[0] + Math.cos(tipHeading) * reach, bend[1] + Math.sin(tipHeading) * reach];
  return { from, bend, tip, heading, tipHeading };
};

const onTwig = ({ from, bend, tip }: Twig, s: number): Point => {
  const mix = (axis: 0 | 1) => (1 - s) ** 2 * from[axis] + 2 * (1 - s) * s * bend[axis] + s * s * tip[axis];
  return [mix(0), mix(1)];
};

export const growBranch = (season: Season, seed = 5): BranchDrawing => {
  const random = createRandom(seed);
  const bough = boughPath();
  const stems: Stem[] = [
    { d: bough, width: 1.9, at: 0, length: 1 },
    { d: bough, width: 3.1, at: 0, length: 0.68 },
    { d: bough, width: 4.4, at: 0, length: 0.34 },
  ];
  const growths: Growth[] = [];

  const add = (kind: Growth['kind'], [x, y]: Point, angle: number, scale: number, at: number) =>
    growths.push({
      kind,
      x: round(x),
      y: round(y),
      angle: round((angle * 180) / Math.PI, 0),
      scale: round(scale, 2),
      tone: Math.floor(random() * 3),
      at: round(Math.min(1, at), 2),
    });

  const dress = (twig: Twig, length: number, at: number, bearsFruit: boolean) => {
    const { from, bend, tip, heading, tipHeading } = twig;
    stems.push({ d: `M${write(from)}Q${write(bend)} ${write(tip)}`, width: round(1 + length / 90), at, length: 1 });

    // Leaves take turns on both sides, about as far apart on every twig.
    const count = Math.max(2, Math.round(length / 17));
    for (let index = 0; index < count; index += 1) {
      const place = (index + 0.9) / (count + 0.6);
      const side = index % 2 === 0 ? 1 : -1;
      const angle = heading + (tipHeading - heading) * place + side * between(random, 0.6, 1);
      const size = between(random, 0.86, 1.18) * (1.08 - place * 0.2);
      const when = at + 0.12 + place * 0.25;
      const chance = random();
      const spot = onTwig(twig, place);

      if (season === 'winter') {
        if (index > 0) add('bud', spot, angle - side * 0.35, size, when);
      } else if (season === 'spring') {
        if (chance < 0.45) add('blossom', spot, angle, size, when);
        else add('leaf', spot, angle, size * 0.76, when);
      } else if (season === 'summer' || chance > 0.18) {
        add('leaf', spot, angle, size, when);
      }
    }

    if (bearsFruit) add('berries', tip, 0, between(random, 0.8, 1), at + 0.4);
    else if (season === 'winter') add('bud', tip, tipHeading, 1.2, at + 0.4);
    else add('leaf', tip, tipHeading, season === 'spring' ? 0.82 : 1.1, at + 0.4);
  };

  TWIGS.forEach(({ t, side, length }, index) => {
    const isLow = side === 'low';
    // The bough grows leftwards, so its left-hand side is the lower one.
    const heading = headingAt(t) + (isLow ? -1 : 1) * between(random, 0.55, 0.8);
    const grown = length * between(random, 0.94, 1.06);
    const at = t * 0.6;
    const twig = growTwig(random, along(t), heading, grown, isLow ? 0.3 : 0.05);
    const bears = season === 'winter' ? isLow && index !== 4 : season === 'autumn' && (index === 2 || index === 8);
    dress(twig, grown, at, bears);

    // The long ones fork.
    if (length > 80) {
      const fork = growTwig(random, onTwig(twig, 0.42), twig.heading + 0.75, grown * 0.5, 0.35);
      dress(fork, grown * 0.5, at + 0.12, season === 'winter');
    }
  });

  const end = along(1);
  if (season === 'winter') add('bud', end, headingAt(0.98), 1.3, 1);
  else add('leaf', end, headingAt(0.98), season === 'spring' ? 0.85 : 1.15, 1);

  return { stems, growths };
};

/** Month as in `Date.getMonth()`. */
export const seasonOf = (month: number): Season =>
  (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((month + 1) % 12) / 3)] as Season;
