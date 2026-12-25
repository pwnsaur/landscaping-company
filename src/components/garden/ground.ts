import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';
import { during, easeOut, smooth } from '@/drawing/ease';

import { beds, paving, PLOT, plotOutline, pond, POND_MIDDLE } from './plot';
import { circle } from './shapes';
import type { Sketch } from './sketch';
import { inTurn, type Moment, shareOf, WHEN } from './timeline';

const { garden } = tokens.color;

/** What lies flat: the plot itself, lawn, beds, paving and water. */
export const createGround = ({ ctx, camera, tracePath, fillShape, pencil }: Sketch) => {
  const drawPlot = ({ progress }: Moment) => {
    const arrive = smooth(shareOf(progress, WHEN.plotArrives));
    // A soft shadow, so the model stands on something.
    camera.at(0, 0, -PLOT.thickness);
    const reach = 25 * camera.scale;
    ctx.save();
    ctx.translate(camera.x, camera.y + 12);
    ctx.scale(1, Math.max(0.3, camera.overhead) * 0.8);
    const shade = ctx.createRadialGradient(0, 0, reach * 0.45, 0, 0, reach);
    shade.addColorStop(0, garden.shadow);
    shade.addColorStop(1, `${garden.shadow}00`);
    ctx.globalAlpha = 0.75 * arrive;
    ctx.fillStyle = shade;
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.restore();

    fillShape(plotOutline, garden.soilDeep, arrive, -PLOT.thickness);
    // The cut through the soil: every side that faces the viewer.
    for (let index = 1; index < plotOutline.length; index += 1) {
      const from = plotOutline[index - 1]!;
      const to = plotOutline[index]!;
      if (camera.depth((from[0] + to[0]) / 2, (from[1] + to[1]) / 2) > 2) continue;
      ctx.globalAlpha = arrive;
      ctx.fillStyle = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? garden.soil : garden.soilDeep;
      ctx.beginPath();
      camera.at(from[0], from[1]);
      ctx.moveTo(camera.x, camera.y);
      camera.at(to[0], to[1]);
      ctx.lineTo(camera.x, camera.y);
      camera.at(to[0], to[1], -PLOT.thickness);
      ctx.lineTo(camera.x + 0.4, camera.y);
      camera.at(from[0], from[1], -PLOT.thickness);
      ctx.lineTo(camera.x - 0.4, camera.y);
      ctx.fill();
    }
    fillShape(plotOutline, garden.plot, arrive);
    ctx.strokeStyle = garden.line;
    pencil(plotOutline, smooth(shareOf(progress, WHEN.outlineDrawn)), 0.8 * (1 - shareOf(progress, WHEN.outlineLeaves)), 1.3);
  };

  /** Rolled out in strips, back and forth, the way a lawn is mown. */
  const drawLawn = ({ progress }: Moment) => {
    const laid = shareOf(progress, WHEN.lawn);
    if (laid <= 0) return;
    const strips = 17;
    ctx.save();
    tracePath(plotOutline);
    ctx.clip();
    for (let index = 0; index < strips; index += 1) {
      const share = smooth(inTurn(laid, index, strips, 0.3));
      if (!share) continue;
      const left = PLOT.left + index * 2;
      const depth = (PLOT.back - PLOT.front) * share;
      const [front, back] = index % 2 ? [PLOT.back - depth, PLOT.back] : [PLOT.front, PLOT.front + depth];
      fillShape(
        [[left, front], [left + 2.03, front], [left + 2.03, back], [left, back]],
        index % 2 ? garden.lawn : garden.lawnLight,
        1
      );
    }
    ctx.restore();
  };

  const drawBeds = ({ progress }: Moment) => {
    const dug = shareOf(progress, WHEN.beds);
    beds.forEach((bed, index) => fillShape(bed, garden.leafDeep, 0.92 * inTurn(dug, index, beds.length)));
  };

  /** Slabs are set down one after another. */
  const drawPaving = ({ progress }: Moment) => {
    const laid = shareOf(progress, WHEN.paving);
    if (laid <= 0) return;
    paving.forEach((slabs, area) => {
      const share = during(laid, area * 0.16, 0.52 + area * 0.16);
      slabs.forEach((slab, index) => {
        const down = easeOut(inTurn(share, index, slabs.length, 0.3));
        if (!down) return;
        const lift = (1 - down) * 1.4;
        fillShape(slab, (index * 7 + area) % 5 ? garden.stone : garden.stoneShade, Math.min(1, down * 1.6), lift);
      });
    });
  };

  const drawPond = ({ progress, evening, seconds }: Moment) => {
    const filled = smooth(shareOf(progress, WHEN.pond));
    if (filled <= 0) return;
    const [x, y] = POND_MIDDLE;
    const grown = pond.map(([pointX, pointY]): Point => [x + (pointX - x) * filled, y + (pointY - y) * filled]);
    fillShape(grown.map(([pointX, pointY]): Point => [x + (pointX - x) * 1.09, y + (pointY - y) * 1.12]), garden.stoneShade, filled);
    fillShape(grown, garden.water, 1);

    // The sky in the water, and rings that travel outwards.
    ctx.save();
    tracePath(grown);
    ctx.clip();
    camera.at(x, y);
    const reach = 4 * camera.scale;
    const sky = ctx.createLinearGradient(camera.x - reach * 0.5, camera.y - reach * 0.6, camera.x + reach * 0.3, camera.y + reach * 0.5);
    sky.addColorStop(0, evening > 0.5 ? garden.ember : garden.waterLight);
    sky.addColorStop(1, `${garden.waterLight}00`);
    ctx.globalAlpha = 0.5 * filled;
    ctx.fillStyle = sky;
    ctx.fillRect(camera.x - reach * 2, camera.y - reach * 2, reach * 4, reach * 4);
    ctx.strokeStyle = garden.petal;
    for (let ring = 0; ring < 3; ring += 1) {
      const travel = (seconds * 0.12 + ring / 3) % 1;
      pencil(circle([7.4, 4.5], 0.3 + travel * 2.4, 28), 1, (1 - travel) * 0.32 * filled, 0.9);
    }
    ctx.restore();
  };

  return { drawPlot, drawLawn, drawBeds, drawPaving, drawPond };
};
