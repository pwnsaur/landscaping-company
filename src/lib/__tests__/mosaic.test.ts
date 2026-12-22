import { mosaicSpans } from '@/lib/mosaic';

test('small sets get a balanced row of their own', () => {
  expect(mosaicSpans(0)).toEqual([]);
  expect(mosaicSpans(1)).toEqual([12]);
  expect(mosaicSpans(2)).toEqual([7, 5]);
  expect(mosaicSpans(3)).toEqual([4, 4, 4]);
  expect(mosaicSpans(4)).toEqual([7, 5, 5, 7]);
  expect(mosaicSpans(5)).toEqual([7, 5, 4, 4, 4]);
});

test('every row is full, so no card is ever left alone', () => {
  for (let total = 1; total <= 40; total += 1) {
    const spans = mosaicSpans(total);
    expect(spans).toHaveLength(total);

    let filled = 0;
    for (const span of spans) {
      filled += span;
      expect(filled).toBeLessThanOrEqual(12);
      if (filled === 12) filled = 0;
    }
    expect(filled).toBe(0);
  }
});
