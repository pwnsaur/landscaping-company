import { tokens } from '@/design-system';
import { during, easeOut, smooth, TAU } from '@/drawing/ease';

import { createFlowers, createLeaves, createShrubs, createTrees, drawPuff, type Flower, type GrownTree } from './foliage';
import { HOUSE, plotOutline } from './plot';
import type { Sketch } from './sketch';
import { inTurn, type Moment, shareOf, WHEN } from './timeline';

const { garden } = tokens.color;

/** Everything that grows, and the shadows on the ground. */
export const createPlanting = ({ ctx, camera, tracePath, fillShape }: Sketch) => {
  const leaves = createLeaves();
  const trees = createTrees();
  const shrubs = createShrubs();
  const flowers = createFlowers();

  /** Crowns seen from straight above would hide the plan, so they thin out while it is drawn. */
  const crownAlpha = () => 1 - 0.86 * during(camera.overhead, 0.88, 0.995);

  /** Trees grow up during the works and keep growing in the years after. */
  const treeSize = (tree: GrownTree, index: number, { progress, years }: Moment) => {
    const grown = tree.isOld ? smooth(shareOf(progress, WHEN.oldTreesArrive)) : easeOut(inTurn(shareOf(progress, WHEN.trees), index, trees.length));
    return grown * (0.88 + 0.16 * years);
  };

  /** Shadows lie on the plot, away from the light, and end where it ends. */
  const drawShadows = (moment: Moment) => {
    ctx.save();
    tracePath(plotOutline);
    ctx.clip();
    ctx.fillStyle = garden.shadow;

    const house = shareOf(moment.progress, WHEN.houseShadow) * 0.3;
    const { left, right, front, back } = HOUSE;
    fillShape([[left, back], [right, front], [right + 2.6, front + 1.4], [right + 2.6, back + 1.6], [left + 2, back + 1.6]], garden.shadow, house);

    trees.forEach((tree, index) => {
      const size = treeSize(tree, index, moment);
      if (!size) return;
      camera.at(tree.at[0] + tree.crown * 0.55 * size, tree.at[1] + tree.crown * 0.35 * size);
      const reach = tree.crown * camera.scale * size;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.ellipse(camera.x, camera.y, reach * 1.1, reach * 0.85 * Math.max(0.25, camera.overhead), 0, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  };

  const drawTree = (tree: GrownTree, index: number, moment: Moment) => {
    const size = treeSize(tree, index, moment);
    if (size <= 0) return;
    const { seconds, isStill } = moment;
    const [x, y] = tree.at;
    const sway = isStill ? 0 : 0.006 * Math.sin(seconds * 0.8 + tree.phase) + 0.003 * Math.sin(seconds * 1.7 + x);

    ctx.globalAlpha = crownAlpha();
    ctx.strokeStyle = tree.kind === 'birch' ? garden.wall : garden.soil;
    ctx.lineCap = 'round';
    camera.at(x, y);
    const [footX, footY, scale] = [camera.x, camera.y, camera.scale];
    camera.at(x + sway * tree.height * 0.5, y, tree.height * 0.5 * size);
    const [forkX, forkY] = [camera.x, camera.y];
    ctx.lineWidth = Math.max(1.2, tree.height * 0.036 * scale * size);
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(forkX, forkY);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.8, tree.height * 0.014 * scale * size);
    ctx.beginPath();
    for (const puff of tree.puffs) {
      camera.at(x + (puff.x - x) * size, y + (puff.y - y) * size, puff.z * size);
      ctx.moveTo(forkX, forkY);
      ctx.lineTo(camera.x, camera.y);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';

    for (const puff of tree.puffs) {
      drawPuff(ctx, camera, leaves, { ...puff, x: x + (puff.x - x) * size, y: y + (puff.y - y) * size, radius: puff.radius * size }, size, sway);
    }
  };

  const drawShrub = (shrub: (typeof shrubs)[number], index: number, { progress }: Moment) => {
    const grown = easeOut(inTurn(shareOf(progress, WHEN.shrubs), index, shrubs.length));
    if (!grown) return;
    ctx.globalAlpha = Math.min(1, grown * 2);
    drawPuff(ctx, camera, leaves, shrub, grown, 0);
  };

  const drawBed = (bed: readonly Flower[], index: number, { progress, years: bloom, seconds, isStill }: Moment) => {
    const up = inTurn(shareOf(progress, WHEN.flowers), index, flowers.length, 0.6);
    if (up <= 0) return;
    const heads: Record<string, [number, number, number][]> = {};
    const add = (colour: string, x: number, y: number, radius: number) => (heads[colour] ??= []).push([x, y, radius]);

    ctx.globalAlpha = 1;
    ctx.strokeStyle = garden.leafLight;
    ctx.beginPath();
    let stroke = 1;
    for (const { x, y, height: tall, head, kind, lean: bend, phase, start } of bed) {
      const grown = easeOut(during(up, start * 0.6, start * 0.6 + 0.4));
      if (!grown) continue;
      const reach = tall * grown * (0.85 + 0.25 * bloom);
      const wind = isStill ? 0 : 0.05 * Math.sin(seconds * 1.1 - x * 0.35 + phase * 0.3);
      camera.at(x, y);
      const [footX, footY, scale] = [camera.x, camera.y, camera.scale];
      stroke = Math.max(0.8, scale * 0.05);
      camera.at(x + (bend + wind) * reach, y, reach);
      const [headX, headY] = [camera.x, camera.y];
      ctx.moveTo(footX, footY);
      ctx.lineTo(headX, headY);

      if (kind === 'grass') {
        for (const side of [-0.32, 0.28]) {
          camera.at(x + (side + wind) * reach, y, reach * 0.78);
          ctx.moveTo(footX, footY);
          ctx.lineTo(camera.x, camera.y);
        }
        continue;
      }
      const open = scale * grown * head * (0.45 + 0.55 * bloom);
      if (kind === 'daisy') {
        add(garden.petal, headX, headY, open * 0.16);
        add(garden.heart, headX, headY, open * 0.06);
      } else if (kind === 'poppy') add(garden.poppy, headX, headY, open * 0.15);
      else if (kind === 'umbel') {
        // A dome of tiny flowers.
        for (let dot = -3; dot <= 3; dot += 1) {
          add(garden.petal, headX + dot * open * 0.07, headY + dot * dot * open * 0.012 + (dot % 2) * open * 0.035, open * 0.045);
        }
      } else {
        for (let dot = 0; dot < 5; dot += 1) {
          add(garden.lupin, headX + (footX - headX) * dot * 0.1, headY + (footY - headY) * dot * 0.1, open * (0.045 + dot * 0.011));
        }
      }
    }
    ctx.lineWidth = stroke;
    ctx.stroke();

    // The hearts of the daisies come last, on top of their petals.
    for (const colour of [garden.lupin, garden.poppy, garden.petal, garden.heart]) {
      if (!heads[colour]) continue;
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (const [x, y, radius] of heads[colour]) {
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, TAU);
      }
      ctx.fill();
    }
  };

  /** All of it, each with its distance, to be drawn from the back to the front. */
  const standing = (moment: Moment) => [
    ...trees.map((tree, index) => ({ depth: camera.depth(tree.at[0], tree.at[1]), draw: () => drawTree(tree, index, moment) })),
    ...shrubs.map((shrub, index) => ({ depth: camera.depth(shrub.x, shrub.y), draw: () => drawShrub(shrub, index, moment) })),
    ...flowers.map((bed, index) => ({
      depth: camera.depth(bed[0]!.x, bed.reduce((sum, { y }) => sum + y, 0) / bed.length) - 1,
      draw: () => drawBed(bed, index, moment),
    })),
  ];

  return { trees, flowers, drawShadows, standing };
};
