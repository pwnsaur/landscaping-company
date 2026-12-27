import { createRandom } from '@/drawing/random';

import { createPlant, growthAt, reachOf, settleHeight } from '../plants';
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

  const settled = (seed: number, place: { pressed: number; around: number; tallest: number }) => {
    const plant = grow(seed);
    settleHeight(plant, { ...place, scale: 1.1, random: createRandom(seed) });
    return { reach: reachOf(plant, 1.1), stem: plant.height };
  };
  const seeds = Array.from({ length: 50 }, (_, seed) => seed);

  test('a planted flower stays near its neighbours, however high the press', () => {
    const reaches = seeds.map((seed) => settled(seed, { pressed: 900, around: 200, tallest: 500 }).reach);

    expect(Math.max(...reaches)).toBeLessThanOrEqual(200 * 1.35);
    expect(Math.min(...reaches)).toBeGreaterThan(180);
    expect(new Set(reaches.map(Math.round)).size).toBeGreaterThan(10);
  });

  test('the same flower is taller for a press higher up', () => {
    const [low, middle, high] = [80, 200, 300].map(
      (pressed) => settled(7, { pressed, around: 200, tallest: 500 }).reach
    );
    expect(low).toBeLessThan(middle!);
    expect(middle).toBeLessThan(high!);
  });

  test('a planted flower never passes the tallest of the meadow and always has a stem', () => {
    const tall = seeds.map((seed) => settled(seed, { pressed: 900, around: 200, tallest: 210 }).reach);
    expect(Math.max(...tall)).toBeLessThanOrEqual(210);

    const small = seeds.map((seed) => settled(seed, { pressed: 0, around: 40, tallest: 80 }).stem);
    expect(Math.min(...small)).toBeGreaterThanOrEqual(26);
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
