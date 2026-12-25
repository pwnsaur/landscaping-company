import { tokens } from '@/design-system';
import { easeOut, smooth, TAU } from '@/drawing/ease';

import { benches, FIRE, HOUSE, lamps, WINDOWS } from './plot';
import { circle } from './shapes';
import type { Sketch } from './sketch';
import { inTurn, type Moment, shareOf, WHEN } from './timeline';

const { garden } = tokens.color;

/** What the garden is there for: a place to sit, a fire and lights along the paths. */
export const createEvening = ({ ctx, camera, fillShape, glow, face }: Sketch) => {
  /** How far back the benches stand. */
  const depth = () => camera.depth(8, -2.5);

  const drawBenches = ({ progress }: Moment) => {
    const up = shareOf(progress, WHEN.benches);
    if (up <= 0) return;
    const drop = (1 - easeOut(up)) * 1.5;
    for (const [x, y] of benches) {
      face([[x - 0.95, y, drop], [x + 0.95, y, drop], [x + 0.95, y, 0.45 + drop], [x - 0.95, y, 0.45 + drop]], garden.roofShade, up, 0);
      face([[x - 1, y - 0.05, 0.45 + drop], [x + 1, y - 0.05, 0.45 + drop], [x + 1, y + 0.5, 0.45 + drop], [x - 1, y + 0.5, 0.45 + drop]], garden.wood, up, 0);
    }
  };

  const drawFire = ({ progress, evening, seconds, isStill }: Moment) => {
    const up = shareOf(progress, WHEN.fire);
    if (up <= 0) return;
    const [x, y] = FIRE;
    fillShape(circle(FIRE, 0.62, 20), garden.soilDeep, up, 0);
    fillShape(circle(FIRE, 0.62, 20), garden.soil, up, 0.35);
    fillShape(circle(FIRE, 0.5, 20), garden.shadow, up, 0.35);
    if (!evening) return;
    const flicker = isStill ? 1 : 0.9 + 0.07 * Math.sin(seconds * 7.3) + 0.05 * Math.sin(seconds * 11.9);
    glow(x, y, 0.05, 5.4, 0.42 * evening * flicker, camera.overhead);
    glow(x, y, 0.6, 1.3, 0.95 * evening * flicker);
    camera.at(x, y, 0.4);
    ctx.globalAlpha = evening;
    ctx.fillStyle = garden.lamp;
    const size = camera.scale * 0.3;
    ctx.beginPath();
    ctx.moveTo(camera.x - size, camera.y);
    ctx.quadraticCurveTo(camera.x - size * 0.9, camera.y - size * 1.2, camera.x + size * 0.15 * flicker, camera.y - size * 3.1 * flicker);
    ctx.quadraticCurveTo(camera.x + size * 1.1, camera.y - size * 1.1, camera.x + size, camera.y);
    ctx.fill();
  };

  const drawLamps = ({ progress, evening }: Moment) => {
    const up = shareOf(progress, WHEN.lamps);
    lamps.forEach(([x, y], index) => {
      const placed = easeOut(inTurn(up, index, lamps.length));
      if (!placed) return;
      camera.at(x, y);
      const [footX, footY, scale] = [camera.x, camera.y, camera.scale];
      camera.at(x, y, 0.62 * placed);
      ctx.globalAlpha = placed;
      ctx.strokeStyle = garden.stone;
      ctx.lineWidth = Math.max(1, scale * 0.09);
      ctx.beginPath();
      ctx.moveTo(footX, footY);
      ctx.lineTo(camera.x, camera.y);
      ctx.stroke();
      const lit = smooth(inTurn(evening, index, lamps.length));
      if (!lit) return;
      ctx.globalAlpha = lit;
      ctx.fillStyle = garden.lamp;
      ctx.beginPath();
      ctx.arc(camera.x, camera.y, Math.max(1.2, scale * 0.1), 0, TAU);
      ctx.fill();
      glow(x, y, 0.1, 2.3, 0.5 * lit, camera.overhead);
    });
  };

  /** Dusk settles over the garden first, then the lights come on. */
  const drawDusk = ({ evening }: Moment, { width, height }: { width: number; height: number }) => {
    if (!evening) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.34 * evening;
    ctx.fillStyle = garden.shadow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    for (const [from, to] of WINDOWS) glow((from + to) / 2, HOUSE.front - 1.4, 0.05, 2 + (to - from) * 0.9, 0.36 * evening, camera.overhead);
    for (const [from, to, bottom, top] of WINDOWS) {
      glow((from + to) / 2, HOUSE.front, (bottom + top) / 2, 1.2 + (to - from), 0.2 * evening);
    }
  };

  return { depth, drawBenches, drawFire, drawLamps, drawDusk };
};
