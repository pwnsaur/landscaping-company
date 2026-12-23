import { growVine } from '../vine';

describe('growVine', () => {
  it('ends in its last leaf', () => {
    const { path, length, leaves } = growVine([{ x: 5, top: 0, bottom: 400, leaf: 100 }]);
    expect(path).toBe('M5 0V100');
    expect(length).toBe(100);
    expect(leaves).toEqual([1]);
  });

  it('counts a crossing by its length, not its height', () => {
    const { length, leaves } = growVine([
      { x: 0, top: 0, bottom: 500, leaf: 250 },
      { x: 340, top: 580, bottom: 1000, leaf: 780 },
    ]);
    const across = length - 500 - 200;

    expect(across).toBeGreaterThan(Math.hypot(340, 80));
    expect(across).toBeLessThan(340 + 80);
    expect(leaves[0]).toBeCloseTo(250 / length);
    expect(leaves[1]).toBe(1);
  });

  it('is empty without stops', () => {
    expect(growVine([])).toEqual({ path: '', length: 0, leaves: [] });
  });
});
