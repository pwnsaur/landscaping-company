import { curve, type Point } from '@/drawing/curve';

import { circle, line, roundedRect, slabsAlong, slabsAround } from './shapes';

/**
 * The garden, in metres: a 34 × 24 m plot with the house at the back left. `[0, 0]` is the
 * middle, `y` runs away from the viewer. Everything the plan shows is built from this file.
 */
export const PLOT = { left: -17, front: -12, right: 17, back: 12, thickness: 1.1 };

/** Something with a soft edge all the way round. */
const soft = (through: readonly Point[]) => curve(through, { isClosed: true, parts: 9 });

export const plotOutline = roundedRect(PLOT.left, PLOT.front, PLOT.right, PLOT.back, 0.9);

export const HOUSE = { left: -13, front: 4.2, right: -3, back: 10, eaves: 2.9, ridge: 5.4, overhang: 0.45 };

export const houseOutline = line([
  [HOUSE.left, HOUSE.front],
  [HOUSE.right, HOUSE.front],
  [HOUSE.right, HOUSE.back],
  [HOUSE.left, HOUSE.back],
]);

export const houseRidge = line(
  [
    [HOUSE.left, (HOUSE.front + HOUSE.back) / 2],
    [HOUSE.right, (HOUSE.front + HOUSE.back) / 2],
  ],
  false
);

/** Windows and the terrace door on the front wall: `[left, right, bottom, top]`. */
export const WINDOWS = [
  [-12, -10.6, 0.9, 2.2],
  [-9.4, -6.2, 0.08, 2.3],
  [-5.2, -3.9, 0.9, 2.2],
] as const;

/** Heights of the untouched ground, as a surveyor draws them. */
export const contours = [0, 1, 2, 3, 4].map((index) =>
  curve(
    [
      [-17, -9 + index * 4.1],
      [-10, -10.2 + index * 4.4],
      [-3, -7.4 + index * 3.9],
      [4, -8.6 + index * 4.2],
      [11, -10.4 + index * 4.7],
      [17, -8.2 + index * 4.3],
    ],
    { parts: 9 }
  )
);

/** The walk around the plot on the first visit. */
export const walk = curve(
  [
    [-8, -12],
    [-6.5, -6],
    [-11.5, -2],
    [-6, 1.8],
    [1.5, 0.5],
    [3.2, 6],
    [8.6, 4.6],
    [12.4, -1.5],
    [7.6, -6.4],
    [1.2, -5.2],
  ],
  { parts: 16 }
);

const terraceSlabs = Array.from({ length: 11 * 4 }, (_, index): Point[] => {
  const left = -12.5 + (index % 11);
  const front = 0.1 + Math.floor(index / 11);
  return [
    [left + 0.04, front + 0.04],
    [left + 0.96, front + 0.04],
    [left + 0.96, front + 0.96],
    [left + 0.04, front + 0.96],
  ];
});

export const FIRE: Point = [8, -5.2];

/** Everything laid in stone, in the order it is laid. */
export const paving: Point[][][] = [
  terraceSlabs,
  slabsAlong(line([[-7.9, -11.9], [-7.9, 0]], false), 1.7, 0.82, 0.2),
  slabsAlong(curve([[-1.6, 1.2], [0.8, -0.6], [2.6, -3.2], [5.2, -4.6]], { parts: 9 }), 1.35, 0.72, 0.24),
  slabsAround(FIRE, [
    [0.95, 1.6, 9],
    [1.68, 2.35, 14],
    [2.43, 3.05, 19],
  ]),
];

/** Outline of the paved areas as the plan shows them. */
export const pavingOutlines: Point[][] = [
  line([[-12.5, 0.1], [-1.5, 0.1], [-1.5, 4.1], [-12.5, 4.1]]),
  circle(FIRE, 3.1),
  circle(FIRE, 0.62, 20),
];

/** Everything about the pond grows from here. */
export const POND_MIDDLE: Point = [6.6, 4.8];

export const pond = soft([
  [3.6, 4.2],
  [5.6, 2.7],
  [8.4, 2.9],
  [9.7, 4.8],
  [8.5, 6.8],
  [6.2, 6.5],
  [4.4, 6.6],
]);

export const beds: Point[][] = [
  soft([[-16.2, -11.1], [-10.4, -11.3], [-9.7, -9.4], [-12.8, -8], [-14, -3.2], [-16.1, -1.8]]),
  soft([[11.8, -10.8], [15.9, -11.1], [16.1, -1.6], [13.6, -0.9], [12.4, -3.6], [12.1, -7]]),
  soft([[-1.4, 10.9], [9.6, 11.1], [10, 9], [5, 8.5], [0.4, 8.8]]),
  soft([[-5.8, -11.3], [4.6, -11.3], [5.4, -9.9], [0.2, -8.9], [-5.8, -9.8]]),
  soft([[-0.8, 2.2], [1, 2], [1.7, 4.2], [0.4, 6.4], [-1.9, 6.2], [-1.5, 4.4]]),
];

export type TreeKind = 'oak' | 'birch' | 'apple';

export type Tree = { at: Point; height: number; crown: number; kind: TreeKind; isOld?: boolean };

/** `isOld`: stood here before the garden, and stays. */
export const trees: Tree[] = [
  { at: [12.6, 8], height: 9.6, crown: 3.7, kind: 'oak', isOld: true },
  { at: [-15.2, 10.2], height: 8, crown: 2.1, kind: 'birch' },
  { at: [0.6, 10], height: 7.2, crown: 1.9, kind: 'birch' },
  { at: [2.8, 10.4], height: 6, crown: 1.6, kind: 'birch' },
  { at: [-15.2, 2.4], height: 5.2, crown: 1.8, kind: 'apple' },
  { at: [14.6, 0.4], height: 5.8, crown: 1.9, kind: 'oak' },
  { at: [-14.4, -6.4], height: 4.4, crown: 1.7, kind: 'apple' },
  { at: [14.2, -8.6], height: 4.8, crown: 1.8, kind: 'apple' },
];

export type Shrub = { at: Point; radius: number; isPale?: boolean };

const hedge = (from: Point, to: Point): Shrub[] => {
  const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.72);
  return Array.from({ length: count + 1 }, (_, index) => ({
    at: [from[0] + ((to[0] - from[0]) * index) / count, from[1] + ((to[1] - from[1]) * index) / count],
    radius: 0.68,
  }));
};

export const shrubs: Shrub[] = [
  ...hedge([-13.6, 11.2], [-3.4, 11.2]),
  ...hedge([16.1, 1.8], [16.1, 5]),
  { at: [-15.4, -10.2], radius: 0.9 },
  { at: [-13.6, -10.4], radius: 0.6, isPale: true },
  { at: [-15.4, -3.6], radius: 0.75, isPale: true },
  { at: [15.2, -4.6], radius: 0.85 },
  { at: [13.4, -10.4], radius: 0.7, isPale: true },
  { at: [6.8, 10.2], radius: 0.95 },
  { at: [8.6, 10.2], radius: 0.7, isPale: true },
  { at: [-4.8, -10.6], radius: 0.65, isPale: true },
  { at: [3.8, -10.6], radius: 0.8 },
  { at: [-0.6, 5.4], radius: 0.7 },
  { at: [-13.9, 4.6], radius: 0.65, isPale: true },
];

/** Two benches at the fire. */
export const benches: Point[] = [
  [8, -2.55],
  [5.2, -3.6],
];

/** Low lights along the way from the gate to the door and on to the fire. */
export const lamps: Point[] = [
  [-9.3, -9.6],
  [-6.5, -6.6],
  [-9.3, -3.6],
  [-1.2, -0.6],
  [3.4, -2.2],
  [4.6, -6.6],
  [11.2, -2.6],
  [3.2, 3.2],
];

/** Measurements beside the plan: `[from, to]`. */
export const measures: (readonly [Point, Point])[] = [
  [[-17, -13.4], [-7.9, -13.4]],
  [[-7.9, -13.4], [17, -13.4]],
  [[-18.4, -12], [-18.4, 0.1]],
  [[-18.4, 0.1], [-18.4, 12]],
];
