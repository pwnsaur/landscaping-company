import { tokens } from '@/design-system';

import { createCamera, type Point } from './camera';
import { createFlowers, createLeaves, createShrubs, createTrees, drawPuff, type Flower, type GrownTree } from './foliage';
import {
  beds,
  contours,
  FIRE,
  HOUSE,
  houseOutline,
  houseRidge,
  lamps,
  measures,
  paving,
  pavingOutlines,
  PLOT,
  plotOutline,
  pond,
  walk,
  WINDOWS,
} from './plot';
import { circle, line } from './shapes';
import { during, inTurn, settle, shotAt, smooth, storyAt } from './timeline';

const { garden } = tokens.color;

/** Sharper than 2x is invisible here and costs a lot of pixels. */
const MAX_PIXEL_RATIO = 2;
/** How quickly the picture catches up with the scroll, per second. Gives the camera some weight. */
const FOLLOW = 7;
/** The camera leans this far towards the pointer, in radians. */
const LEAN = { turn: 0.055, tilt: 0.022 };

/** Px between the text and the garden beside it. */
const TEXT_GAP = 24;

const TAU = Math.PI * 2;

type Options = {
  /** The tall element that is scrolled through while the picture stays in place. */
  track: HTMLElement;
  /** Text the garden keeps clear of when it stands beside it. */
  text: HTMLElement;
  /** Called when the story moves: 1.5 is halfway through the second step. */
  onStory: (story: number) => void;
};

/**
 * Draws a plot that becomes a plan and then a garden as `track` is scrolled through. CSS
 * sets `--garden-held: 1` on the canvas when the page holds it in place meanwhile; otherwise it
 * shows the finished garden. Returns a cleanup function.
 */
export const growGarden = (canvas: HTMLCanvasElement, { track, text, onStory }: Options): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camera = createCamera();
  const leaves = createLeaves();
  const trees = createTrees();
  const shrubs = createShrubs();
  const flowers = createFlowers();

  let width = 0;
  let height = 0;
  /** Share of the width that the text at the left needs. */
  let free = 0;
  /** The page holds the picture in place while `track` scrolls by. Otherwise the garden is shown finished. */
  let isHeld = false;
  let frame = 0;
  let last = 0;
  let seconds = 0;
  let isOnScreen = false;
  let progress = -1;
  let story = -1;
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };

  // --- Small drawing tools -------------------------------------------------------------------

  const tracePath = (points: readonly Point[], z = 0) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      camera.at(x, y, z);
      if (index) ctx.lineTo(camera.x, camera.y);
      else ctx.moveTo(camera.x, camera.y);
    });
  };

  const fillShape = (points: readonly Point[], colour: string, alpha: number, z = 0) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    tracePath(points, z);
    ctx.fill();
  };

  /** Draws the first `share` of a line, like a pencil on its way. */
  const pencil = (points: readonly Point[], share: number, alpha: number, stroke = 1.1, z = 0) => {
    if (share <= 0 || alpha <= 0) return;
    const end = share * (points.length - 1);
    const whole = Math.floor(end);
    const drawn = points.slice(0, whole + 1);
    if (whole < points.length - 1) {
      const [fromX, fromY] = points[whole]!;
      const [toX, toY] = points[whole + 1]!;
      drawn.push([fromX + (toX - fromX) * (end - whole), fromY + (toY - fromY) * (end - whole)]);
    }
    ctx.globalAlpha = alpha;
    ctx.lineWidth = stroke;
    tracePath(drawn, z);
    ctx.stroke();
  };

  /** Soft light on the ground or in the air. */
  const glow = (x: number, y: number, z: number, radius: number, alpha: number, flat = 1) => {
    if (alpha <= 0) return;
    camera.at(x, y, z);
    const size = radius * camera.scale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.translate(camera.x, camera.y);
    ctx.scale(1, flat);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    light.addColorStop(0, garden.ember);
    light.addColorStop(0.35, `${garden.ember}55`);
    light.addColorStop(1, `${garden.ember}00`);
    ctx.fillStyle = light;
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.restore();
  };

  // --- The ground ----------------------------------------------------------------------------

  const drawPlot = (arrive: number) => {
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
  };

  /** Rolled out in strips, back and forth, the way a lawn is mown. */
  const drawLawn = (laid: number) => {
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

  /** Slabs are set down one after another. */
  const drawPaving = (laid: number) => {
    if (laid <= 0) return;
    paving.forEach((slabs, area) => {
      const share = during(laid, area * 0.16, 0.52 + area * 0.16);
      slabs.forEach((slab, index) => {
        const down = settle(inTurn(share, index, slabs.length, 0.3));
        if (!down) return;
        const lift = (1 - down) * 1.4;
        fillShape(slab, (index * 7 + area) % 5 ? garden.stone : garden.stoneShade, Math.min(1, down * 1.6), lift);
      });
    });
  };

  const drawPond = (filled: number, evening: number) => {
    if (filled <= 0) return;
    const [x, y] = [6.6, 4.8];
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

  // --- The plan ------------------------------------------------------------------------------

  const drawSurvey = (now: number) => {
    const fade = 1 - during(now, 0.17, 0.25);
    if (!fade) return;
    ctx.strokeStyle = garden.line;
    contours.forEach((contour, index) => pencil(contour, smooth(during(now, -0.22 + index * 0.03, 0.02 + index * 0.03)), 0.2 * fade));

    // Two people walk the plot together and leave a dotted line.
    const walked = smooth(during(now, -0.08, 0.17));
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

  const treeCircles = trees.map(({ at, crown }) => ({ at, crown, ring: circle(at, crown) }));
  const plan = [
    ...pavingOutlines,
    ...paving.slice(1).flat().map((slab) => line(slab)),
    pond,
    pond.map(([x, y]): Point => [6.6 + (x - 6.6) * 0.72, 4.8 + (y - 4.8) * 0.72]),
    ...beds,
  ];

  const drawPlan = (now: number) => {
    const alpha = 0.92 * (1 - 0.94 * during(now, 0.52, 0.68));
    const drawn = during(now, 0.23, 0.43);
    if (drawn <= 0 || alpha < 0.06) return;

    ctx.strokeStyle = garden.line;
    plan.forEach((shape, index) => pencil(shape, smooth(inTurn(drawn, index, plan.length, 0.4)), alpha));

    // Joints of the terrace, planting in the beds, trees as an architect marks them.
    const details = during(now, 0.32, 0.45);
    for (let x = -11.5; x < -2; x += 1) pencil([[x, 0.1], [x, 4.1]], details, alpha * 0.42, 0.8);
    for (let y = 1.1; y < 4; y += 1) pencil([[-12.5, y], [-1.5, y]], details, alpha * 0.42, 0.8);
    treeCircles.forEach(({ at: [x, y], crown, ring }, index) => {
      const share = smooth(inTurn(details, index, trees.length));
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
    const measured = during(now, 0.28, 0.4);
    const measureAlpha = 0.85 * (1 - during(now, 0.45, 0.52));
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

  // --- What stands on the ground -------------------------------------------------------------

  type Corner = readonly [x: number, y: number, z: number];

  const face = (corners: readonly Corner[], colour: string, solid: number, stroke: number) => {
    ctx.beginPath();
    corners.forEach(([x, y, z], index) => {
      camera.at(x, y, z);
      if (index) ctx.lineTo(camera.x, camera.y);
      else ctx.moveTo(camera.x, camera.y);
    });
    ctx.closePath();
    ctx.globalAlpha = solid;
    ctx.fillStyle = colour;
    ctx.fill();
    if (stroke > 0) {
      ctx.globalAlpha = stroke;
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = garden.line;
      ctx.stroke();
    }
  };

  const drawHouse = (now: number, evening: number) => {
    const { left, right, front, back, eaves, ridge, overhang } = HOUSE;
    const middle = (front + back) / 2;
    const arrive = during(now, -0.3, -0.05);
    // A pale model on the empty plot, lines on the plan, then a real house.
    const above = during(camera.overhead, 0.86, 0.99);
    const real = during(now, 0.47, 0.62);
    const solid = arrive * Math.max(real, 0.16 * (1 - above));
    const stroke = arrive * 0.85 * (1 - during(now, 0.52, 0.66));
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
    const planLines = arrive * (1 - during(now, 0.5, 0.58)) * Math.max(0.35, above);
    pencil(houseOutline, during(now, -0.3, -0.02), planLines, 1.6);
    pencil(houseRidge, during(now, -0.1, 0.02), planLines * above, 1);
  };

  /** Crowns seen from straight above would hide the plan, so they thin out while it is drawn. */
  const crownAlpha = () => 1 - 0.86 * during(camera.overhead, 0.88, 0.995);

  /** Trees grow up during the works and keep growing in the years after. */
  const treeSize = (tree: GrownTree, index: number, now: number, years: number) => {
    const grown = tree.isOld ? smooth(during(now, -0.24, -0.02)) : settle(inTurn(during(now, 0.57, 0.82), index, trees.length));
    return grown * (0.88 + 0.16 * years);
  };

  /** Shadows lie on the plot, away from the light, and end where it ends. */
  const drawShadows = (now: number, years: number) => {
    ctx.save();
    tracePath(plotOutline);
    ctx.clip();
    ctx.fillStyle = garden.shadow;

    const house = during(now, 0.5, 0.64) * 0.3;
    const { left, right, front, back } = HOUSE;
    fillShape([[left, back], [right, front], [right + 2.6, front + 1.4], [right + 2.6, back + 1.6], [left + 2, back + 1.6]], garden.shadow, house);

    trees.forEach((tree, index) => {
      const size = treeSize(tree, index, now, years);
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

  const drawTree = (tree: GrownTree, size: number) => {
    if (size <= 0) return;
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

  const drawBed = (bed: readonly Flower[], up: number, bloom: number) => {
    if (up <= 0) return;
    const heads: Record<string, [number, number, number][]> = {};
    const add = (colour: string, x: number, y: number, radius: number) => (heads[colour] ??= []).push([x, y, radius]);

    ctx.globalAlpha = 1;
    ctx.strokeStyle = garden.leafLight;
    ctx.beginPath();
    let stroke = 1;
    for (const { x, y, height: tall, head, kind, lean: bend, phase, start } of bed) {
      const grown = settle(during(up, start * 0.6, start * 0.6 + 0.4));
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

  const drawBench = (up: number) => {
    if (up <= 0) return;
    const drop = (1 - settle(up)) * 1.5;
    for (const [x, y] of [[8, -2.55], [5.2, -3.6]] as const) {
      face([[x - 0.95, y, drop], [x + 0.95, y, drop], [x + 0.95, y, 0.45 + drop], [x - 0.95, y, 0.45 + drop]], garden.roofShade, up, 0);
      face([[x - 1, y - 0.05, 0.45 + drop], [x + 1, y - 0.05, 0.45 + drop], [x + 1, y + 0.5, 0.45 + drop], [x - 1, y + 0.5, 0.45 + drop]], garden.wood, up, 0);
    }
  };

  const drawFire = (up: number, evening: number) => {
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

  const drawLamps = (up: number, evening: number) => {
    lamps.forEach(([x, y], index) => {
      const placed = settle(inTurn(up, index, lamps.length));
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

  // --- One picture ---------------------------------------------------------------------------

  const draw = () => {
    const now = progress;
    const shot = shotAt(now);
    camera.look({
      turn: shot.turn + lean.x * LEAN.turn * (1 - during(shot.tilt, 1.2, 1.57)),
      tilt: Math.min(Math.PI / 2, shot.tilt + lean.y * LEAN.tilt * (1 - during(shot.tilt, 1.2, 1.57))),
      scale: Math.min((width * (1 - free)) / 43, height / 31) * shot.zoom,
      centerX: (width * (1 + free)) / 2,
      centerY: height * (0.5 + 0.07 * Math.cos(shot.tilt)),
    });

    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round';

    const arrive = smooth(during(now, -0.34, -0.1));
    const evening = smooth(during(now, 0.85, 0.97));
    const years = smooth(during(now, 0.78, 1));

    drawPlot(arrive);
    ctx.strokeStyle = garden.line;
    pencil(plotOutline, smooth(during(now, -0.3, 0)), 0.8 * (1 - during(now, 0.52, 0.66)), 1.3);
    drawLawn(during(now, 0.47, 0.64));
    beds.forEach((bed, index) => fillShape(bed, garden.leafDeep, 0.92 * inTurn(during(now, 0.55, 0.7), index, beds.length)));
    drawPond(smooth(during(now, 0.54, 0.66)), evening);
    drawPaving(during(now, 0.5, 0.76));
    drawShadows(now, years);
    drawSurvey(now);
    drawPlan(now);

    // Everything upright, from the back to the front.
    const standing: { depth: number; draw: () => void }[] = [
      { depth: camera.depth((HOUSE.left + HOUSE.right) / 2, HOUSE.front + 1.5), draw: () => drawHouse(now, evening) },
      { depth: camera.depth(8, -2.5), draw: () => drawBench(during(now, 0.72, 0.8)) },
      ...trees.map((tree, index) => ({
        depth: camera.depth(tree.at[0], tree.at[1]),
        draw: () => drawTree(tree, treeSize(tree, index, now, years)),
      })),
      ...shrubs.map((shrub, index) => ({
        depth: camera.depth(shrub.x, shrub.y),
        draw: () => {
          const grown = settle(inTurn(during(now, 0.56, 0.76), index, shrubs.length));
          if (!grown) return;
          ctx.globalAlpha = Math.min(1, grown * 2);
          drawPuff(ctx, camera, leaves, shrub, grown, 0);
        },
      })),
      ...flowers.map((bed, index) => ({
        depth: camera.depth(bed[0]!.x, bed.reduce((sum, { y }) => sum + y, 0) / bed.length) - 1,
        draw: () => drawBed(bed, inTurn(during(now, 0.62, 0.86), index, flowers.length, 0.6), years),
      })),
    ].sort((a, b) => b.depth - a.depth);
    for (const item of standing) item.draw();

    // Dusk settles over the garden first, then the lights come on.
    if (evening) {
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
    }
    drawLamps(during(now, 0.7, 0.8), evening);
    drawFire(during(now, 0.7, 0.78), evening);
    ctx.globalAlpha = 1;
  };

  // --- Following the page --------------------------------------------------------------------

  const readScroll = () => {
    if (isStill || !isHeld) return 1;
    return Math.min(1, -track.getBoundingClientRect().top / (track.offsetHeight - window.innerHeight));
  };

  const report = () => {
    const next = Math.round(storyAt(progress) * 500) / 500;
    if (next === story) return;
    story = next;
    onStory(story);
  };

  const tick = (now: number) => {
    const passed = Math.min(now - last, 100) / 1000;
    last = now;
    seconds += passed;
    const share = 1 - Math.exp(-FOLLOW * passed);
    progress += (readScroll() - progress) * share;
    lean.x += (lean.toX - lean.x) * share * 0.5;
    lean.y += (lean.toY - lean.y) * share * 0.5;
    report();
    draw();
    frame = window.requestAnimationFrame(tick);
  };

  const pause = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const resize = () => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const box = canvas.getBoundingClientRect();
    const beside = text.getBoundingClientRect();
    free = beside.top < box.bottom - 1 && beside.bottom > box.top + 1 ? (beside.right + TEXT_GAP - box.left) / width : 0;
    isHeld = window.getComputedStyle(canvas).getPropertyValue('--garden-held').trim() === '1';
    if (!isHeld) progress = 1;
    draw();
  };

  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    lean.toX = (event.clientX / window.innerWidth) * 2 - 1;
    lean.toY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = Boolean(entry?.isIntersecting);
    if (!isOnScreen) pause();
    else if (!isStill && !frame) {
      last = window.performance.now();
      frame = window.requestAnimationFrame(tick);
    }
  });
  const sizes = new ResizeObserver(resize);

  resize();
  progress = readScroll();
  report();
  draw();
  visibility.observe(canvas);
  sizes.observe(canvas);
  if (!isStill) window.addEventListener('pointermove', follow, { passive: true });

  return () => {
    pause();
    visibility.disconnect();
    sizes.disconnect();
    window.removeEventListener('pointermove', follow);
  };
};
