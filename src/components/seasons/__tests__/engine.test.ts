import { testDrawings } from '@/drawing/__mocks__/testDrawings';

import { drawYear } from '../engine';

/** Spring, on the way to summer, on the way to autumn, on the way to winter, winter. */
const MOMENTS = [0, 0.5, 1.5, 2.6, 3];

testDrawings(
  MOMENTS.map((year) => ({
    name: `the tree at ${year} of the year`,
    size: { width: 600, height: 424 },
    open: (canvas) => drawYear(canvas, () => year),
  }))
);
