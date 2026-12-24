import { createRandom } from '@/drawing/random';

import { createPlant, growthAt, keepBelow, reachOf } from '../plants';
import { SCENES } from '../scenes';
import type { Sprites } from '../sprites';

const head = { width: 80, rise: 30 };
const sprites = { daisies: [head], umbels: [head], poppy: head } as unknown as Sprites;

const grow = (seed: number) =>
  createPlant({
    kind: 'daisy',
    x: 100,
    base: 400,
    height: 200,
    random: createRandom(seed),
    sprites,
    tones: 3,
    start: 500,
  });

describe('meadow plants', () => {
  test('the same seed always grows the same plant', () => {
    expect(grow(7)).toEqual(grow(7));
    expect(grow(7)).not.toEqual(grow(8));
  });

  test('a plant waits for its start, then grows to full height and stays there', () => {
    const plant = grow(7);

    expect(growthAt(plant, 0)).toBe(0);
    expect(growthAt(plant, plant.start)).toBe(0);
    expect(growthAt(plant, plant.start + plant.duration / 2)).toBeGreaterThan(0.5);
    expect(growthAt(plant, plant.start + plant.duration)).toBe(1);
    expect(growthAt(plant, 1_000_000)).toBe(1);
  });

  test('a plant that would pass the limit ends at or just below it, head included', () => {
    const reaches = Array.from({ length: 50 }, (_, seed) => {
      const plant = grow(seed);
      keepBelow(plant, 150, 1.1, createRandom(seed));
      return reachOf(plant, 1.1);
    });

    expect(Math.max(...reaches)).toBeLessThanOrEqual(150);
    expect(Math.min(...reaches)).toBeGreaterThanOrEqual(150 * 0.86);
    expect(new Set(reaches.map(Math.round)).size).toBeGreaterThan(10);
  });

  test('a plant below the limit keeps its height', () => {
    const plant = grow(7);
    keepBelow(plant, 400, 1.1, createRandom(7));
    expect(plant.height).toBe(200);
  });
});

describe('meadow scenes', () => {
  // A canvas can't read CSS variables or color-mix(), and soil appends an alpha to the hex.
  test('use plain six-digit hex colours', () => {
    const colors = Object.values(SCENES).flatMap(({ layers, seedColor }) => [
      seedColor,
      ...layers.flatMap((layer) => [layer.soil.color, ...Object.values(layer.colors).flat()]),
    ]);

    colors.forEach((color) => expect(color).toMatch(/^#[0-9a-f]{6}$/i));
  });

  test('height profiles span the whole width in order', () => {
    Object.values(SCENES).forEach(({ wide, narrow }) => {
      [wide, narrow].forEach((profile) => {
        const positions = profile.map(([position]) => position);
        expect(positions[0]).toBe(0);
        expect(positions.at(-1)).toBe(1);
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
      });
    });
  });
});
