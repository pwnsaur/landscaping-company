import { between, createRandom } from '@/components/meadow/random';

export const LANDSCAPE_WIDTH = 1600;
export const LANDSCAPE_HEIGHT = 600;

export type Treeline = {
  seed: number;
  /** Height of the land, measured from the top of the drawing. */
  land: number;
  /** How much the land rolls. */
  roll: number;
  /** Shortest and tallest tree. */
  trees: readonly [number, number];
  /** 0 = no clearings, 1 = mostly open fields. */
  clearings: number;
};

/** Height of the bare land at `x`, without the trees. */
export const landAt = ({ seed, land, roll }: Treeline, x: number) =>
  land - roll * (0.6 * Math.sin(x * 0.0041 + seed) + 0.4 * Math.sin(x * 0.0097 + seed * 2.3));

/**
 * Outline of a low hill with a forest edge, as an SVG path: spruces, a few rounder
 * broadleaf trees, and clearings between them. Whole numbers keep the page small.
 */
export const treelinePath = (line: Treeline) => {
  const { seed, trees, clearings } = line;
  const random = createRandom(seed);
  const [shortest, tallest] = trees;
  const groundAt = (x: number) => landAt(line, x);
  /** Above 0 the forest stands, below it is a field. */
  const forestAt = (x: number) =>
    0.5 + 0.5 * Math.sin(x * 0.0072 + seed * 1.7) + 0.3 * Math.sin(x * 0.019 + seed) - clearings;

  const point = (x: number, y: number) => `${Math.round(x)} ${Math.round(y)}`;
  let path = `M0 ${LANDSCAPE_HEIGHT}V${Math.round(groundAt(0))}`;
  let x = 0;

  while (x < LANDSCAPE_WIDTH) {
    const density = Math.min(1, forestAt(x) * 1.4);

    if (density <= 0) {
      x += 26;
      path += `L${point(x, groundAt(x))}`;
      continue;
    }

    // Trees get smaller towards the edge of the wood, so it tapers off instead of stopping.
    const height = (shortest + (tallest - shortest) * random() ** 1.4) * (0.15 + density * 0.85);
    const isBroadleaf = random() < 0.3;
    const width = isBroadleaf ? height * between(random, 0.5, 0.75) : height * between(random, 0.2, 0.32);
    const foot = groundAt(x + width);
    const valley = foot - height * between(random, 0.42, 0.68) * density;

    path += isBroadleaf
      ? `Q${point(x + width * 0.1, foot - height * 0.84)} ${point(x + width * 0.5, foot - height * 0.84)}T${point(x + width, valley)}`
      : `L${point(x + width / 2, foot - height)}L${point(x + width, valley)}`;
    x += width;
  }

  return `${path}V${LANDSCAPE_HEIGHT}Z`;
};
