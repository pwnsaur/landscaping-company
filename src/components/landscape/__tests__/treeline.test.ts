import { LANDSCAPE_HEIGHT, treelinePath } from '../treeline';

const options = { seed: 9, land: 392, roll: 24, trees: [16, 46], clearings: 0.42 } as const;

describe('treelinePath', () => {
  test('is stable, so the server and the browser draw the same hills', () => {
    expect(treelinePath(options)).toBe(treelinePath(options));
  });

  test('is a closed shape standing on the bottom edge', () => {
    const path = treelinePath(options);
    expect(path.startsWith(`M0 ${LANDSCAPE_HEIGHT}V`)).toBe(true);
    expect(path.endsWith(`V${LANDSCAPE_HEIGHT}Z`)).toBe(true);
    expect(path).not.toMatch(/NaN|undefined/);
  });

  test('stays small enough to sit in the page', () => {
    expect(treelinePath(options).length).toBeLessThan(5000);
  });
});
