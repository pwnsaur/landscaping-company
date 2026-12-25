import { testDrawings } from '@/drawing/__mocks__/testDrawings';

import { fillAir } from '../airEngine';

testDrawings(
  (['spring', 'summer', 'autumn'] as const).map((season) => ({
    name: `the air in ${season}`,
    size: { width: 1280, height: 600 },
    open: (canvas) => fillAir(canvas, season),
    isAirOnly: true,
  }))
);
