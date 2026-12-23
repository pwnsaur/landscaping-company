import { blow, breezeAt, onBlow } from '@/drawing/breeze';

/** Long after the gust of the test before. */
let now = 0;
beforeEach(() => {
  now += 60_000;
});

describe('breeze', () => {
  test('a gust rises, dies down and is gone', () => {
    blow(0.5, now);

    expect(breezeAt(now)).toBe(0);
    expect(breezeAt(now + 520)).toBeCloseTo(0.5);
    expect(breezeAt(now + 2000)).toBeLessThan(0.25);
    expect(breezeAt(now + 6000)).toBeLessThan(0.01);
  });

  test('it crosses the screen from the side it comes from', () => {
    blow(1, now);
    expect(breezeAt(now + 300, 0, 1000)).toBeGreaterThan(0);
    expect(breezeAt(now + 300, 1000, 1000)).toBe(0);

    now += 60_000;
    blow(-1, now);
    expect(breezeAt(now + 300, 0, 1000)).toBeCloseTo(0);
    expect(breezeAt(now + 300, 1000, 1000)).toBeLessThan(0);
  });

  test('many gusts are never more than a strong one', () => {
    for (let index = 0; index < 20; index += 1) blow(1, now);
    expect(breezeAt(now + 520)).toBe(1);
  });

  test('tells about a gust until it is asked to stop', () => {
    const heard = jest.fn();
    const stop = onBlow(heard);
    blow(0.4, now);
    stop();
    blow(0.8, now);

    expect(heard.mock.calls).toEqual([[0.4]]);
  });
});
