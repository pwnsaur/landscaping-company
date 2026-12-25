import { curve } from '@/drawing/curve';
import { during } from '@/drawing/ease';

import { createCamera } from '../camera';
import { createFlowers } from '../foliage';
import { beds, lamps, paving, PLOT, pond, shrubs, trees, walk } from '../plot';
import { circle, isInside, line, slabsAlong } from '../shapes';
import { inTurn, shotAt, STEP_STARTS, storyAt } from '../timeline';

describe('garden timeline', () => {
  it('counts the story in steps', () => {
    expect(storyAt(-0.3)).toBe(0);
    STEP_STARTS.forEach((start, index) => expect(storyAt(start)).toBeCloseTo(index));
    expect(storyAt(1)).toBe(4);
  });

  it('starts items one after another and finishes them all', () => {
    expect(during(0.5, 0.25, 0.75)).toBeCloseTo(0.5);
    const halfway = [0, 1, 2, 3].map((index) => inTurn(0.5, index, 4));
    expect(halfway).toEqual([...halfway].sort((a, b) => b - a));
    expect([0, 1, 2, 3].map((index) => inTurn(0, index, 4))).toEqual([0, 0, 0, 0]);
    [0, 1, 2, 3].forEach((index) => expect(inTurn(1, index, 4)).toBeCloseTo(1));
  });

  it('looks at the plan from straight above and at the garden from the side', () => {
    expect(shotAt(0.35)).toMatchObject({ turn: 0, tilt: Math.PI / 2 });
    expect(shotAt(1).tilt).toBeLessThan(Math.PI / 4);
    expect(shotAt(2)).toEqual(shotAt(1));
    expect(shotAt(-2)).toEqual(shotAt(-0.35));
  });
});

describe('garden camera', () => {
  const look = (tilt: number, turn = 0) => {
    const camera = createCamera();
    camera.look({ turn, tilt, scale: 10, centerX: 100, centerY: 50 });
    return camera;
  };

  it('draws the plan to scale from above', () => {
    const camera = look(Math.PI / 2);
    camera.at(3, 2);
    expect(camera.x).toBeCloseTo(130);
    expect(camera.y).toBeCloseTo(30);
  });

  it('shows height, and what is near larger than what is far, from the side', () => {
    const camera = look(Math.PI / 6);
    camera.at(0, 0, 5);
    const top = camera.y;
    camera.at(0, 0);
    expect(top).toBeLessThan(camera.y);
    camera.at(0, -10);
    const near = camera.scale;
    camera.at(0, 10);
    expect(near).toBeGreaterThan(camera.scale);
  });
});

describe('garden plot', () => {
  it('keeps everything on the plot', () => {
    const points = [
      ...beds.flat(),
      ...paving.flat(2),
      ...pond,
      ...walk,
      ...lamps,
      ...trees.map(({ at }) => at),
      ...shrubs.map(({ at }) => at),
    ];
    points.forEach(([x, y]) => {
      expect(Math.abs(x)).toBeLessThanOrEqual(PLOT.right);
      expect(Math.abs(y)).toBeLessThanOrEqual(PLOT.back + 0.05);
    });
  });

  it('plants flowers inside their beds, the same ones every time', () => {
    const flowers = createFlowers();
    flowers.forEach((bed, index) => {
      expect(bed.length).toBeGreaterThan(20);
      bed.forEach(({ x, y }) => expect(isInside([x, y], beds[index]!)).toBe(true));
    });
    expect(createFlowers()).toEqual(flowers);
  });
});

describe('garden shapes', () => {
  it('closes closed lines and leaves open ones open', () => {
    const corners = [[0, 0], [2, 0], [2, 2]] as const;
    expect(line(corners).at(-1)).toEqual([0, 0]);
    expect(line(corners, false).at(-1)).toEqual([2, 2]);
    expect(curve(corners)[0]).toEqual([0, 0]);
    expect(circle([0, 0], 1).at(-1)![0]).toBeCloseTo(1);
  });

  it('lays slabs along a path without overlaps', () => {
    const slabs = slabsAlong([[0, 0], [10, 0]], 2, 0.8, 0.2);
    expect(slabs).toHaveLength(10);
    expect(slabs[1]![0]![0]).toBeGreaterThan(slabs[0]![1]![0]);
  });
});
