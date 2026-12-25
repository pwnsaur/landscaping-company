import { tokens } from '@/design-system';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export const { seasons: colors } = tokens.color;

/** What is in the air: petals, seeds, leaves or snow. Sizes in tree heights, speeds in tree heights a second. */
type Drift = { count: number; size: readonly [number, number]; fall: readonly [number, number]; sideways: number };

type Tones = readonly [string, string, string, string];

type SeasonSpec = {
  sky: string;
  hill: string;
  ground: string;
  /** Leaves from the shaded to the lit side of the crown. None in winter. */
  leaves?: Tones;
  /** What is scattered in the grass. */
  flowers?: readonly [string, string];
  /** Leaves per twig and their size. The first pass fills the crown, the second catches the light. */
  foliage: { shade: number; lit: number; size: readonly [number, number] } | null;
  /** Height of the sun above the middle of the drawing, in halves of its size: high in summer, low in winter. */
  sun: { x: number; y: number; size: number; strength: number };
  drift: Drift;
};

type LeafColors = { shade: string; leaf: string; lit: string; glint: string; flower: string; flowerAlt: string };

const leafy = ({ shade, leaf, lit, glint, flower, flowerAlt }: LeafColors) => ({
  leaves: [shade, leaf, lit, glint] as const,
  flowers: [flower, flowerAlt] as const,
});

/** What makes a season: its light, its land, its leaves and what is in the air. */
export const SPECS: Record<Season, SeasonSpec> = {
  spring: {
    ...colors.spring,
    ...leafy(colors.spring),
    foliage: { shade: 0.8, lit: 3.4, size: [0.008, 0.014] },
    sun: { x: 0.5, y: 0.38, size: 0.13, strength: 0.75 },
    drift: { count: 9, size: [0.007, 0.011], fall: [0.05, 0.09], sideways: 0.05 },
  },
  summer: {
    ...colors.summer,
    ...leafy(colors.summer),
    foliage: { shade: 1.6, lit: 4, size: [0.011, 0.018] },
    sun: { x: 0.8, y: 0.3, size: 0.15, strength: 1 },
    drift: { count: 7, size: [0.004, 0.006], fall: [-0.03, -0.012], sideways: 0.04 },
  },
  autumn: {
    ...colors.autumn,
    ...leafy(colors.autumn),
    foliage: { shade: 0.7, lit: 2.7, size: [0.01, 0.017] },
    sun: { x: 0.6, y: 0.16, size: 0.16, strength: 0.8 },
    drift: { count: 9, size: [0.012, 0.018], fall: [0.07, 0.13], sideways: 0.08 },
  },
  winter: {
    ...colors.winter,
    foliage: null,
    sun: { x: 0.52, y: 0.06, size: 0.12, strength: 0.7 },
    drift: { count: 34, size: [0.004, 0.0085], fall: [0.045, 0.1], sideways: 0.02 },
  },
};

/** The colour of a leaf by the light on it, from the shaded (-1) to the lit side (1). `from` 1 leaves out the deepest shade. */
export const toneOf = (season: Season, light: number, from: 0 | 1 = 0) => {
  const rank = light > 0.55 ? 3 : light > 0.05 ? 2 : light > -0.45 ? 1 : 0;
  return SPECS[season].leaves?.[Math.max(from, rank)] ?? colors.snow;
};
