import Branch from '@/components/landscape/Branch';
import { letGo } from '@/components/landscape/BranchFall';
import { growBranch, seasonOf } from '@/components/landscape/growBranch';
import { render } from '@/utils/test-utils';

let mockPath = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPath,
  useRouter: () => ({}),
}));

describe('Branch', () => {
  test.each([
    ['/', false],
    ['/projects', true],
    ['/about', true],
  ])('%s', (path, isShown) => {
    mockPath = path;
    const { container } = render(<Branch season='summer' />);
    expect(Boolean(container.querySelector('svg'))).toBe(isShown);
  });

  test('a new page lets something fall, but not while the branch still unfolds', () => {
    mockPath = '/';
    const { container, rerender } = render(<Branch season='summer' />);
    const goTo = (path: string) => {
      mockPath = path;
      rerender(<Branch season='summer' />);
      return container.querySelector('[aria-hidden]')?.childElementCount;
    };
    expect(goTo('/projects')).toBe(1);
    expect(goTo('/about')).toBe(2);
    goTo('/');
    expect(goTo('/projects')).toBe(1);
  });
});

describe('letGo', () => {
  test.each([
    ['winter', 9],
    ['spring', 4],
    ['summer', 1],
    ['autumn', 2],
  ] as const)('%s: a few pieces, from where they grew', (season, count) => {
    const { growths } = growBranch(season);
    const { pieces } = letGo(season, growths);
    expect(pieces).toHaveLength(count);
    for (const { x, y } of pieces) expect(growths.some((growth) => growth.x === x && growth.y === y)).toBe(true);
  });
});

describe('growBranch', () => {
  const kinds = (season: Parameters<typeof growBranch>[0]) =>
    new Set(growBranch(season).growths.map(({ kind }) => kind));

  test('is the same on the server and in the browser', () => {
    expect(growBranch('autumn')).toEqual(growBranch('autumn'));
  });

  test('wears what the season brings', () => {
    expect(kinds('spring')).toEqual(new Set(['leaf', 'blossom']));
    expect(kinds('summer')).toEqual(new Set(['leaf']));
    expect(kinds('autumn')).toEqual(new Set(['leaf', 'berries']));
    expect(kinds('winter')).toEqual(new Set(['bud', 'berries']));
  });

  test('knows the season from the month', () => {
    expect([0, 2, 4, 5, 8, 10, 11].map(seasonOf)).toEqual([
      'winter', 'spring', 'spring', 'summer', 'autumn', 'autumn', 'winter',
    ]);
  });
});
