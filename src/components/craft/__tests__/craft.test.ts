import { testDrawings } from '@/drawing/__mocks__/testDrawings';

import { type Craft, REACH } from '../crafts';
import { drawCraft } from '../engine';

testDrawings(
  (Object.keys(REACH) as Craft[]).map((craft) => ({
    name: `the craft ${craft}`,
    size: { width: 480, height: 240 * (REACH[craft].up + REACH[craft].down) },
    open: (canvas) => drawCraft(canvas, craft),
    comesToRest: craft === 'design',
  }))
);
