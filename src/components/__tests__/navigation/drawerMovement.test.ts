import { settlePath } from '@/components/navigation/drawerMovement';

const speedAt = (path: ReturnType<typeof settlePath>, ms: number) =>
  ((path.at(ms + 1) - path.at(ms)) / 1) * 1000;

describe('the way the phone menu moves by itself', () => {
  test('sets off at the speed the finger had', () => {
    expect(speedAt(settlePath(0.4, 1, 5), 0)).toBeCloseTo(5, 0);
    expect(speedAt(settlePath(0.6, 0, -5), 0)).toBeCloseTo(-5, 0);
    // Let go at rest it starts gently.
    expect(speedAt(settlePath(0, 1), 0)).toBeLessThan(0.5);
  });

  test('ends exactly at its place, soon, and never swings past it', () => {
    for (const [from, to, velocity] of [[0, 1, 0], [0.9, 1, 30], [0.2, 0, -30], [0.5, 1, -1], [1, 0, 0]] as const) {
      const { places, duration } = settlePath(from, to, velocity);
      expect(places[0]).toBeCloseTo(from);
      expect(places.at(-1)).toBe(to);
      expect(duration).toBeLessThan(450);
      const steps = places.slice(1).map((place, index) => (place - places[index]!) * Math.sign(to - from));
      if (velocity * (to - from) >= 0) expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    }
  });

  test('a fast flick arrives sooner', () => {
    expect(settlePath(0.3, 1, 8).at(80)).toBeGreaterThan(settlePath(0.3, 1).at(80));
  });
});
