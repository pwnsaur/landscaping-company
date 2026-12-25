import { curve } from '../curve';
import { clamp, during, easeOut, mix, smooth } from '../ease';

describe('getting from one thing to the next', () => {
  it.each([['clamp', clamp], ['smooth', smooth], ['easeOut', easeOut]])('%s begins at 0, ends at 1 and never leaves that way', (_, ease) => {
    expect([-3, 0, 1, 7].map(ease)).toEqual([0, 0, 1, 1]);
    const way = Array.from({ length: 11 }, (__, index) => ease(index / 10));
    expect(way).toEqual([...way].sort((a, b) => a - b));
  });

  it('knows how far something is and what that makes', () => {
    expect([0, 0.3, 0.5, 0.9].map((at) => during(at, 0.3, 0.7))).toEqual([0, 0, expect.closeTo(0.5), 1]);
    expect(mix(10, 20, 0.25)).toBe(12.5);
  });
});

describe('a line through a few points', () => {
  const corners = [[0, 0], [10, 0], [10, 10]] as const;

  it('passes through each of them, from the first to the last', () => {
    const line = curve(corners, { parts: 4 });
    expect(line).toHaveLength(9);
    expect([line[0], line[4], line[8]]).toEqual(corners);
  });

  it('comes back to where it began when it is closed', () => {
    const line = curve(corners, { isClosed: true, parts: 4 });
    expect(line).toHaveLength(13);
    expect(line[12]).toEqual([0, 0]);
  });
});
