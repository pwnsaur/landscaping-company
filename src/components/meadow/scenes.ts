import { tokens } from '@/design-system';

import type { PlantKind } from './plants';

const { scene } = tokens.color;

/** Plant height along the width: `[position 0–1, height as a share of the canvas]`. */
type Profile = readonly (readonly [number, number])[];

export type LayerSpec = {
  colors: { stems: string[]; petal: string; petalShade: string; heart: string; poppy: string; spire: string };
  /** Average px between grass blades and between flowering plants. */
  bladeEvery: number;
  flowerEvery: number;
  /** Share of the profile height this layer reaches. */
  reach: number;
  /** Relative odds of each plant. */
  mix: Partial<Record<PlantKind, number>>;
  stroke: number;
  scale: number;
  /** Where the plants stand, as a share of the canvas height above its bottom edge. */
  rise: number;
  /** Ms before the first plant starts growing. */
  delay: number;
  /** Colour washed over the foot of the plants (share of the canvas height), so they fade into soil or haze instead of ending in a line. */
  soil: { color: string; height: number };
};

export type SceneSpec = {
  seed: number;
  wide: Profile;
  narrow: Profile;
  layers: LayerSpec[];
  /** Drifting seeds in the light. */
  seeds: number;
  seedColor: string;
  /** What grows where the visitor presses the meadow. Leave out where nothing should. */
  planted?: Pick<LayerSpec, 'colors' | 'mix' | 'stroke' | 'scale'>;
};

const silhouette = (color: string) => ({
  stems: [color],
  petal: color,
  petalShade: color,
  heart: color,
  poppy: color,
  spire: color,
});

export const SCENES = {
  /** Home hero: low under the headline on the left, tall on the right. */
  hero: {
    seed: 24,
    wide: [
      [0, 0.25],
      [0.08, 0.19],
      [0.24, 0.17],
      [0.46, 0.2],
      [0.6, 0.32],
      [0.74, 0.5],
      [0.86, 0.62],
      [0.94, 0.66],
      [1, 0.58],
    ],
    narrow: [
      [0, 0.26],
      [0.3, 0.19],
      [0.6, 0.23],
      [0.85, 0.31],
      [1, 0.34],
    ],
    layers: [
      {
        colors: { ...silhouette(scene.grassFar), petal: scene.petal, petalShade: scene.petalShade, heart: scene.heart },
        bladeEvery: 7,
        flowerEvery: 34,
        reach: 0.8,
        mix: { oat: 4, umbel: 2.4, cattail: 0.8, daisy: 1.6 },
        stroke: 1.1,
        scale: 0.62,
        rise: 0.05,
        delay: 250,
        soil: { color: scene.grassFar, height: 0.3 },
      },
      {
        colors: {
          stems: [scene.grassMid, scene.grassMidLight, scene.grassMidDark],
          petal: scene.petal,
          petalShade: scene.petalShade,
          heart: scene.heart,
          poppy: scene.poppy,
          spire: scene.lupin,
        },
        bladeEvery: 6,
        flowerEvery: 30,
        reach: 0.95,
        mix: { daisy: 5, umbel: 2.8, oat: 2.6, spire: 1.1, poppy: 1.2, cattail: 0.4 },
        stroke: 1.6,
        scale: 1,
        rise: 0.02,
        delay: 500,
        soil: { color: scene.grassMidDark, height: 0.2 },
      },
      {
        colors: silhouette(scene.ground),
        bladeEvery: 5,
        flowerEvery: 74,
        reach: 0.62,
        mix: { oat: 3.4, cattail: 1, fern: 2, umbel: 1 },
        stroke: 1.9,
        scale: 1.15,
        rise: 0,
        delay: 150,
        soil: { color: scene.ground, height: 0.1 },
      },
    ],
    seeds: 16,
    seedColor: scene.petal,
    planted: {
      colors: {
        stems: [scene.grassMidDark],
        petal: scene.petal,
        petalShade: scene.petalShade,
        heart: scene.heart,
        poppy: scene.poppy,
        spire: scene.lupin,
      },
      mix: { daisy: 4, poppy: 2, umbel: 1.5, spire: 1.5 },
      stroke: 1.7,
      scale: 1.1,
    },
  },
  /** Low silhouette growing out of the footer on every page. */
  footer: {
    seed: 8,
    wide: [
      [0, 0.8],
      [0.12, 0.62],
      [0.32, 0.42],
      [0.55, 0.4],
      [0.76, 0.6],
      [0.9, 0.86],
      [1, 0.92],
    ],
    narrow: [
      [0, 0.7],
      [0.35, 0.45],
      [0.7, 0.55],
      [1, 0.85],
    ],
    layers: [
      {
        colors: silhouette(scene.footer),
        bladeEvery: 6,
        flowerEvery: 38,
        reach: 1,
        mix: { oat: 5, cattail: 2, daisy: 1.6, umbel: 3, fern: 0.8 },
        stroke: 1.3,
        scale: 0.62,
        rise: 0,
        delay: 100,
        soil: { color: scene.footer, height: 0.04 },
      },
    ],
    seeds: 0,
    seedColor: scene.petal,
    // In colour, so the visitor can tell their own flowers from the evening silhouettes.
    planted: {
      colors: {
        stems: [scene.footer],
        petal: scene.petal,
        petalShade: scene.petalShade,
        heart: scene.heart,
        poppy: scene.poppy,
        spire: scene.lupin,
      },
      mix: { daisy: 4, poppy: 3, umbel: 1.5, spire: 1.5 },
      stroke: 1.5,
      scale: 0.8,
    },
  },
  /** Dark plants in front of a photo, growing out of the `Band` below it (About page). */
  photo: {
    seed: 31,
    wide: [
      [0, 0.86],
      [0.1, 0.7],
      [0.26, 0.44],
      [0.5, 0.36],
      [0.74, 0.5],
      [0.9, 0.78],
      [1, 0.94],
    ],
    narrow: [
      [0, 0.8],
      [0.35, 0.45],
      [0.7, 0.5],
      [1, 0.85],
    ],
    layers: [
      {
        colors: silhouette(scene.ground),
        bladeEvery: 6,
        flowerEvery: 42,
        reach: 1,
        mix: { oat: 4, cattail: 2, daisy: 1.4, umbel: 3.2, fern: 1.2 },
        stroke: 1.5,
        scale: 0.85,
        rise: 0,
        delay: 200,
        soil: { color: scene.ground, height: 0.05 },
      },
    ],
    seeds: 0,
    seedColor: scene.petal,
  },
  /** In the colour of the page, in front of the wide views on the projects page. */
  page: {
    seed: 17,
    wide: [
      [0, 0.9],
      [0.12, 0.66],
      [0.3, 0.4],
      [0.52, 0.34],
      [0.72, 0.46],
      [0.88, 0.74],
      [1, 0.92],
    ],
    narrow: [
      [0, 0.85],
      [0.35, 0.45],
      [0.7, 0.42],
      [1, 0.8],
    ],
    layers: [
      {
        colors: silhouette(scene.page),
        bladeEvery: 5,
        flowerEvery: 46,
        reach: 1,
        mix: { oat: 4, cattail: 1.2, daisy: 1.4, umbel: 3 },
        stroke: 1.6,
        scale: 0.85,
        rise: 0,
        delay: 200,
        soil: { color: scene.page, height: 0.3 },
      },
    ],
    seeds: 0,
    seedColor: scene.petal,
  },
} as const satisfies Record<string, SceneSpec>;

export type SceneName = keyof typeof SCENES;
