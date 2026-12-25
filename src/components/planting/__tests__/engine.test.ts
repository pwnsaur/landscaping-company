import { testDrawings } from '@/drawing/__mocks__/testDrawings';

import { drawPlanting } from '../engine';

testDrawings(
  [390, 1280].map((width) => ({
    name: `the garden in the making, ${width} px wide`,
    size: { width, height: 500 },
    open: (canvas) => drawPlanting(canvas),
  }))
);
