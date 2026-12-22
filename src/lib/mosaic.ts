/** Columns (of 12) a picture takes up in a mosaic. */
export type MosaicSpan = 4 | 5 | 7 | 12;

/** Space between columns, as a share of the mosaic's width. */
export const MOSAIC_GAP = 0.026;

/**
 * Splits `total` pictures into rows of two (one wide, one narrow, swapping sides) and rows of
 * three, taking turns, so a long list keeps its rhythm and never leaves a picture on its own.
 */
export const mosaicSpans = (total: number): MosaicSpan[] => {
  if (total === 1) return [12];

  const spans: MosaicSpan[] = [];
  let isPairNext = true;
  let isWideFirst = true;

  while (spans.length < total) {
    const left = total - spans.length;
    const isPair: boolean = left === 2 || left === 4 || (left !== 3 && isPairNext);

    if (isPair) {
      spans.push(...((isWideFirst ? [7, 5] : [5, 7]) as MosaicSpan[]));
      isWideFirst = !isWideFirst;
    } else {
      spans.push(4, 4, 4);
    }
    isPairNext = !isPair;
  }

  return spans;
};

const WIDE_RATIO = 3 / 2;
const column = (1 - 11 * MOSAIC_GAP) / 12;
const width = (span: number) => span * column + (span - 1) * MOSAIC_GAP;

/** Width ÷ height per span. The narrow picture in a pair comes out exactly as tall as the wide one. */
export const MOSAIC_RATIO: Record<MosaicSpan, number> = {
  12: 21 / 9,
  7: WIDE_RATIO,
  5: Number(((WIDE_RATIO * width(5)) / width(7)).toFixed(4)),
  4: 1,
};
