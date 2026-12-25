import { tokens } from '@/design-system';
import { during } from '@/drawing/ease';

import { HOUSE, houseOutline, houseRidge, WINDOWS } from './plot';
import type { Corner, Sketch } from './sketch';
import { type Moment, shareOf, WHEN } from './timeline';

const { garden } = tokens.color;

/** The house that was there before the garden. */
export const createHouse = ({ ctx, camera, pencil, face }: Sketch) => {
  /** How far back it stands. */
  const depth = () => camera.depth((HOUSE.left + HOUSE.right) / 2, HOUSE.front + 1.5);

  const drawHouse = ({ progress, evening }: Moment) => {
    const { left, right, front, back, eaves, ridge, overhang } = HOUSE;
    const middle = (front + back) / 2;
    const arrive = shareOf(progress, WHEN.houseArrives);
    // A pale model on the empty plot, lines on the plan, then a real house.
    const above = during(camera.overhead, 0.86, 0.99);
    const real = shareOf(progress, WHEN.houseBuilt);
    const solid = arrive * Math.max(real, 0.16 * (1 - above));
    const stroke = arrive * 0.85 * (1 - shareOf(progress, WHEN.houseStrokesLeave));
    const showsRight = camera.depth(1, 0) < 0;

    const gable = (x: number): Corner[] => [
      [x, front, 0],
      [x, front, eaves],
      [x, middle, ridge],
      [x, back, eaves],
      [x, back, 0],
    ];
    const slope = (y: number): Corner[] => {
      const drop = ((ridge - eaves) / (middle - front)) * overhang;
      const edge = y < middle ? y - overhang : y + overhang;
      return [
        [left - overhang, edge, eaves - drop],
        [right + overhang, edge, eaves - drop],
        [right + overhang, middle, ridge],
        [left - overhang, middle, ridge],
      ];
    };

    if (solid > 0.01) {
      face(slope(back), garden.roofShade, solid, stroke);
      face(gable(showsRight ? right : left), garden.wallShade, solid, stroke);
      face([[left, front, 0], [right, front, 0], [right, front, eaves], [left, front, eaves]], garden.wall, solid, stroke);

      for (const [from, to, bottom, top] of WINDOWS) {
        const pane: Corner[] = [[from, front, bottom], [to, front, bottom], [to, front, top], [from, front, top]];
        face(pane, garden.glass, real * 0.92, 0);
        if (evening) face(pane, garden.lamp, evening, 0);
        const half = (from + to) / 2;
        ctx.strokeStyle = garden.wallShade;
        ctx.globalAlpha = real;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        camera.at(half, front, bottom);
        ctx.moveTo(camera.x, camera.y);
        camera.at(half, front, top);
        ctx.lineTo(camera.x, camera.y);
        ctx.stroke();
      }
      face(slope(front), garden.roof, solid, stroke);
    }

    ctx.strokeStyle = garden.line;
    const planLines = arrive * (1 - shareOf(progress, WHEN.houseLinesLeave)) * Math.max(0.35, above);
    pencil(houseOutline, shareOf(progress, WHEN.houseOutlineDrawn), planLines, 1.6);
    pencil(houseRidge, shareOf(progress, WHEN.ridgeDrawn), planLines * above, 1);
  };

  return { depth, draw: drawHouse };
};
