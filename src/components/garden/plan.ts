import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';
import { smooth, TAU } from '@/drawing/ease';

import type { Flower, GrownTree } from './foliage';
import { beds, contours, measures, paving, pavingOutlines, pond, POND_MIDDLE, walk } from './plot';
import { circle, line } from './shapes';
import type { Sketch } from './sketch';
import { inTurn, type Moment, shareOf, WHEN } from './timeline';

const { garden } = tokens.color;

/** Every line of the plan, in the order it is drawn. */
const plan = [
  ...pavingOutlines,
  ...paving.slice(1).flat().map((slab) => line(slab)),
  pond,
  pond.map(([x, y]): Point => [POND_MIDDLE[0] + (x - POND_MIDDLE[0]) * 0.72, POND_MIDDLE[1] + (y - POND_MIDDLE[1]) * 0.72]),
  ...beds,
];

type Planted = { trees: readonly GrownTree[]; flowers: readonly (readonly Flower[])[] };

/** What is on paper before anything is built: the survey and the plan. */
export const createPlan = ({ ctx, camera, pencil }: Sketch, { trees, flowers }: Planted) => {
  const treeCircles = trees.map(({ at, crown }) => ({ at, crown, ring: circle(at, crown) }));

  /** A point on the walk, between the points it is made of. */
  const alongWalk = (share: number): Point => {
    const at = Math.max(0, share) * (walk.length - 1);
    const [fromX, fromY] = walk[Math.floor(at)]!;
    const [toX, toY] = walk[Math.min(walk.length - 1, Math.floor(at) + 1)]!;
    return [fromX + (toX - fromX) * (at % 1), fromY + (toY - fromY) * (at % 1)];
  };

  /** A small figure like the ones in architects' models: a coat that narrows upwards, and a head. */
  const drawWalker = (walked: number, behind: number, colour: string) => {
    const [x, y] = alongWalk(walked - behind);
    camera.at(x, y);
    const [footX, footY, size] = [camera.x, camera.y, camera.scale * 1.15];
    const tall = size * camera.upright;
    ctx.fillStyle = garden.shadow;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.4;
    ctx.beginPath();
    ctx.ellipse(footX + size * 0.3, footY, size * 0.6, size * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(footX - size * 0.17, footY);
    ctx.quadraticCurveTo(footX - size * 0.34, footY - tall * 0.9, footX - size * 0.17, footY - tall * 1.42);
    ctx.quadraticCurveTo(footX, footY - tall * 1.56, footX + size * 0.17, footY - tall * 1.42);
    ctx.quadraticCurveTo(footX + size * 0.34, footY - tall * 0.9, footX + size * 0.17, footY);
    ctx.closePath();
    ctx.arc(footX, footY - tall * 1.56 - size * 0.12, size * 0.17, 0, TAU);
    ctx.fill();
  };

  /** Contour lines of the empty plot, and the walk over it on the first visit. */
  const drawSurvey = ({ progress }: Moment) => {
    const fade = 1 - shareOf(progress, WHEN.surveyLeaves);
    if (!fade) return;
    ctx.strokeStyle = garden.line;
    contours.forEach((contour, index) => pencil(contour, smooth(shareOf(progress, WHEN.contoursDrawn, index * 0.03)), 0.2 * fade));

    // Two people walk the plot together and leave a dotted line.
    const walked = smooth(shareOf(progress, WHEN.walk));
    if (!walked) return;
    ctx.strokeStyle = garden.measure;
    ctx.setLineDash([1, 7]);
    ctx.lineCap = 'round';
    pencil(walk, walked, 0.95 * fade, 2);
    ctx.setLineDash([]);
    ctx.fillStyle = garden.measure;
    ctx.globalAlpha = fade;
    drawWalker(walked, 0, garden.measure);
    drawWalker(walked, 0.045, garden.leafPale);
    ctx.lineCap = 'butt';
  };

  /** What we draw at the table: everything there will be, seen from straight above. */
  const drawPlan = ({ progress }: Moment) => {
    const alpha = 0.92 * (1 - 0.94 * shareOf(progress, WHEN.planLeaves));
    const drawn = shareOf(progress, WHEN.planDrawn);
    if (drawn <= 0 || alpha < 0.06) return;

    ctx.strokeStyle = garden.line;
    plan.forEach((shape, index) => pencil(shape, smooth(inTurn(drawn, index, plan.length, 0.4)), alpha));

    // Joints of the terrace, planting in the beds, trees as an architect marks them.
    const details = shareOf(progress, WHEN.planDetails);
    for (let x = -11.5; x < -2; x += 1) pencil([[x, 0.1], [x, 4.1]], details, alpha * 0.42, 0.8);
    for (let y = 1.1; y < 4; y += 1) pencil([[-12.5, y], [-1.5, y]], details, alpha * 0.42, 0.8);
    treeCircles.forEach(({ at: [x, y], crown, ring }, index) => {
      const share = smooth(inTurn(details, index, treeCircles.length));
      pencil(ring, share, alpha, 1.2);
      for (let ray = 0; ray < 12; ray += 1) {
        const angle = (ray / 12) * TAU;
        const [out, reach] = [Math.cos(angle), Math.sin(angle)];
        pencil([[x + out * 0.3, y + reach * 0.3], [x + out * crown * 0.86, y + reach * crown * 0.86]], share, alpha * 0.4, 0.8);
      }
    });
    ctx.fillStyle = garden.line;
    ctx.globalAlpha = alpha * 0.6 * details;
    ctx.beginPath();
    for (const bed of flowers) {
      for (let index = 0; index < bed.length; index += 3) {
        camera.at(bed[index]!.x, bed[index]!.y);
        ctx.moveTo(camera.x + 1.1, camera.y);
        ctx.arc(camera.x, camera.y, 1.1, 0, TAU);
      }
    }
    ctx.fill();

    // Measurements beside the plan leave first.
    const measured = shareOf(progress, WHEN.measuresDrawn);
    const measureAlpha = 0.85 * (1 - shareOf(progress, WHEN.measuresLeave));
    ctx.strokeStyle = garden.measure;
    measures.forEach(([from, to], index) => {
      const share = smooth(inTurn(measured, index, measures.length, 0.5));
      const isAcross = from[1] === to[1];
      pencil([from, to], share, measureAlpha, 1);
      for (const [x, y] of [from, to]) {
        pencil(isAcross ? [[x, y - 0.45], [x, y + 0.45]] : [[x - 0.45, y], [x + 0.45, y]], share, measureAlpha, 1);
      }
    });
  };

  return { drawSurvey, drawPlan };
};
