import { tokens } from '@/design-system';
import { breezeAt } from '@/drawing/breeze';
import type { Point } from '@/drawing/curve';
import { easeOut } from '@/drawing/ease';
import { openStage, prefersStill } from '@/drawing/stage';

import { createBrush } from './brush';
import { groundAt } from './ground';
import { paintRobin } from './paintRobin';
import { createRobin, type Robin } from './robin';
import { growSapling, paintSapling } from './sapling';
import { createThings } from './things';


const colors = tokens.color.planting;

/** Everything has grown by then. */
const GROWN_MS = 3000;
/** How near the pointer may come to the robin, in tree heights. */
const SHY = 0.22;

/** Where something stands: across in parts of the width, and how much nearer than the edge of the lawn in parts of the height. */
type Spot = readonly [across: number, nearer: number];

/** The bed runs from one spot to the other. `tall` is the height of the tree in parts of the scene. */
type Layout = { tree: Spot; spade: Spot; barrow: Spot; can: Spot; bed: readonly [Spot, Spot]; plants: number; tall: number };

const WIDE: Layout = {
  tree: [0.67, 0.022],
  spade: [0.575, 0.05],
  barrow: [0.79, 0.008],
  can: [0.475, 0.1],
  bed: [[0.13, 0.03], [0.42, 0.075]],
  plants: 8,
  tall: 0.6,
};
const NARROW: Layout = {
  tree: [0.63, 0.02],
  spade: [0.37, 0.045],
  barrow: [0.8, 0.004],
  can: [0.52, 0.115],
  bed: [[-0.06, 0.035], [0.27, 0.075]],
  plants: 4,
  tall: 0.5,
};

/**
 * Draws a garden in the making: a young tree just planted, a row of perennials, and the tools
 * resting beside them. The plants grow in, everything green moves in the site's wind, and a robin
 * comes to sit on the spade. `isGrown` skips the growing; with reduced motion it is drawn once.
 * Returns a cleanup function.
 */
export const drawPlanting = (
  canvas: HTMLCanvasElement,
  { isGrown = false }: { isGrown?: boolean } = {}
): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const brush = createBrush(ctx);
  const things = createThings(ctx, brush);

  const isStill = prefersStill();
  const sapling = growSapling();
  const robin = createRobin({ isThere: isStill || isGrown });

  let width = 0;
  let height = 0;
  let elapsed = isStill || isGrown ? 60_000 : 0;
  let perch: Point = [0, 0];

  const place = () => {
    const layout = width < 700 ? NARROW : WIDE;
    return { ...layout, tall: Math.min(layout.tall * height, width * 0.78) };
  };

  const footOf = ([across, nearer]: Spot): Point => [across * width, (groundAt(across) + nearer) * height];

  /** Draws in tree heights from a point on the ground. */
  const standing = (spot: Spot, paint: () => void, tilt = 0) => {
    const { tall } = place();
    ctx.save();
    ctx.translate(...footOf(spot));
    ctx.scale(tall, tall);
    ctx.rotate(tilt);
    paint();
    ctx.restore();
  };

  const wind = (x: number, phase: number) => {
    if (isStill) return 0;
    const seconds = elapsed / 1000;
    return 0.5 * Math.sin(seconds * 0.8 + phase) + 0.25 * Math.sin(seconds * 1.7 + phase * 2) + 3.4 * breezeAt(performance.now(), x, width);
  };

  const drawTree = () => {
    const { tree } = place();
    const x = tree[0] * width;
    const bend = 0.014 * wind(x, 0);

    standing(tree, () => {
      things.drawShadow(0.12, 0.27, 0.022);
      things.drawSoil(0.19, 0.036, 3);
      // The stake doesn't move, the tree beside it does.
      brush.line([[-0.062, 0], [-0.062, -0.47]], colors.stake, 0.017);
      brush.line([[-0.0665, -0.01], [-0.0665, -0.465]], colors.stakeLight, 0.004);

      ctx.save();
      ctx.transform(1, 0, -bend, 1, 0, 0);
      paintSapling(ctx, brush, sapling, {
        grown: elapsed / GROWN_MS,
        flutterOf: (phase) => (isStill ? 0 : 0.16 * Math.sin((elapsed / 1000) * 1.5 + phase) + bend * 5),
      });
      ctx.restore();

      // The tie between them, a figure of eight.
      const trunk = sapling.trunkAt(0.36)[0] + bend * 0.36;
      brush.line([[-0.07, -0.372], [trunk + 0.012, -0.348]], colors.tie, 0.007);
      brush.line([[-0.07, -0.348], [trunk + 0.012, -0.372]], colors.tie, 0.007);
    });
  };

  const drawRow = () => {
    const { bed, plants, tall } = place();
    const [from, to] = [footOf(bed[0]), footOf(bed[1])];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) / tall;
    const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];

    ctx.save();
    ctx.translate(...middle);
    ctx.scale(tall, tall);
    ctx.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
    things.drawSoil(length / 2 + 0.09, 0.034, 20, 60);
    ctx.restore();

    // Planted one after the other, the nearest last and largest.
    for (let index = 0; index < plants; index += 1) {
      const share = index / (plants - 1);
      const grown = easeOut((elapsed - 250 - index * 170) / 1500);
      if (!grown) continue;
      const x = from[0] + (to[0] - from[0]) * share;
      ctx.save();
      ctx.translate(x, from[1] + (to[1] - from[1]) * share - 0.012 * tall);
      ctx.scale(tall, tall);
      brush.perennial(40 + index, 0.082 + 0.036 * share, wind(x, index), grown, index % 3 === 1 ? colors.lupin : colors.petal);
      ctx.restore();
    }
  };

  const drawSpade = () => {
    const { spade, tall } = place();
    const tilt = 0.12;
    standing(spade, things.drawSpade, tilt);
    standing(spade, () => {
      ctx.translate(0, 0.012);
      things.drawSoil(0.1, 0.03, 9);
    });
    const [x, y] = footOf(spade);
    perch = [x + Math.sin(tilt) * 0.494 * tall, y - Math.cos(tilt) * 0.494 * tall];
  };

  const drawBarrow = () => {
    const { barrow } = place();
    const sway = wind(barrow[0] * width, 4);
    standing(barrow, () => things.drawBarrow(sway, easeOut((elapsed - 900) / 1500)));
  };

  const drawRobin = (now: Robin) => {
    const { near } = now;
    if (!near) return;
    const { tall } = place();
    // In from the upper left, in a shallow arc, and out the same way.
    const x = perch[0] - (1 - near) * (perch[0] + tall * 0.2);
    const y = perch[1] - (1 - near) * height * 0.34 + Math.sin(near * Math.PI) * height * 0.05;
    ctx.save();
    ctx.translate(x, y);
    paintRobin(ctx, brush, now, { size: tall * 0.062, seconds: elapsed / 1000, isStill });
    ctx.restore();
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.globalAlpha = easeOut(elapsed / 700);
    // From far to near
    drawBarrow();
    drawTree();
    drawSpade();
    drawRow();
    standing(place().can, things.drawCan);
    ctx.globalAlpha = 1;
    drawRobin(robin.at(elapsed));
  };

  const comeNear = ({ offsetX, offsetY }: PointerEvent) => {
    if (Math.hypot(offsetX - perch[0], offsetY - perch[1]) < SHY * place().tall) robin.startle(elapsed);
  };

  const stage = openStage(canvas, ctx, {
    onSize: (size) => {
      ({ width, height } = size);
    },
    step: (ms) => {
      elapsed += ms;
    },
    draw,
    isStill,
  });
  canvas.addEventListener('pointermove', comeNear);
  canvas.addEventListener('pointerdown', comeNear);

  return () => {
    stage.close();
    canvas.removeEventListener('pointermove', comeNear);
    canvas.removeEventListener('pointerdown', comeNear);
  };
};
