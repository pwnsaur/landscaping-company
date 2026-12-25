import { testDrawings } from '@/drawing/__mocks__/testDrawings';

import { growMeadow } from '../engine';
import { SCENES, type SceneName } from '../scenes';

testDrawings(
  (Object.keys(SCENES) as SceneName[]).map((scene) => ({
    name: `the meadow ${scene}`,
    size: { width: 390, height: 300 },
    open: (canvas) => growMeadow(canvas, scene),
  }))
);
