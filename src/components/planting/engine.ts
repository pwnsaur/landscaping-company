import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';
import { breezeAt } from '@/utils/breeze';

import { groundAt } from './ground';
import { createRobin, type Robin } from './robin';

const colors = tokens.color.planting;

const MAX_PIXEL_RATIO = 2;
const MAX_STEP_MS = 100;
const TAU = Math.PI * 2;
/** Everything has grown by then. */
const GROWN_MS = 3000;
/** How near the pointer may come to the robin, in tree heights. */
const SHY = 0.22;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;

type Point = readonly [number, number];
type Leaf = { x: number; y: number; size: number; angle: number; tone: string; phase: number; opens: number };
type Twig = { from: Point; bend: Point; to: Point; width: number };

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

/** A young tree: a thin trunk and a light crown. In tree heights, the foot at 0,0. */
const growSapling = () => {
  const random = createRandom(12);
  const twigs: Twig[] = [];
  const leaves: Leaf[] = [];
  const trunkAt = (up: number): Point => [0.018 * Math.sin(up * 3.2), -up];

  for (let index = 0; index < 13; index += 1) {
    const up = 0.4 + index * 0.042;
    const side = index % 2 ? 1 : -1;
    const length = (0.25 - Math.abs(up - 0.56) * 0.36) * between(random, 0.82, 1.12);
    const from = trunkAt(up);
    const rise = between(random, 0.5, 0.85);
    const to: Point = [from[0] + side * length * 0.86, from[1] - length * rise];
    twigs.push({ from, bend: [from[0] + side * length * 0.5, from[1] - length * rise * 0.28], to, width: 0.008 });

    for (let leaf = 0; leaf < 34; leaf += 1) {
      const along = between(random, up > 0.5 ? 0.02 : 0.3, 1.08);
      const x = from[0] + (to[0] - from[0]) * along + between(random, -0.042, 0.042);
      const y = from[1] + (to[1] - from[1]) * along ** 1.3 + between(random, -0.045, 0.04);
      // The light comes from the left, where the sun is.
      const light = -x * 2.4 - (y + 0.68) * 1.5 + between(random, -0.42, 0.42);
      leaves.push({
        x,
        y,
        size: between(random, 0.011, 0.019),
        angle: between(random, -1.1, 1.1) + side * 0.5,
        tone: light > 0.42 ? colors.leafPale : light > 0.05 ? colors.leafLight : light > -0.35 ? colors.leaf : colors.leafDeep,
        phase: random() * TAU,
        opens: random(),
      });
    }
  }
  // The youngest leaves, around the top of the trunk.
  for (let leaf = 0; leaf < 46; leaf += 1) {
    const x = between(random, -0.062, 0.062);
    leaves.push({
      x: trunkAt(0.92)[0] + x,
      y: -0.95 + Math.abs(x) * 0.7 + between(random, -0.05, 0.09),
      size: between(random, 0.011, 0.018),
      angle: between(random, -1.2, 1.2),
      tone: x < 0.01 ? colors.leafPale : colors.leafLight,
      phase: random() * TAU,
      opens: between(random, 0.6, 1),
    });
  }
  // Shade first, light on top.
  const depth = [colors.leafDeep, colors.leaf, colors.leafLight, colors.leafPale] as string[];
  leaves.sort((a, b) => depth.indexOf(a.tone) - depth.indexOf(b.tone));
  return { twigs, leaves, trunkAt };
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

  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sapling = growSapling();
  const robin = createRobin({ isThere: isStill || isGrown });

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let elapsed = isStill || isGrown ? 60_000 : 0;
  let isOnScreen = true;
  let perch: Point = [0, 0];

  const place = () => {
    const layout = width < 700 ? NARROW : WIDE;
    return { ...layout, tall: Math.min(layout.tall * height, width * 0.78) };
  };

  const setUp = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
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

  const line = (points: readonly Point[], color: string, thick: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  const shape = (points: readonly Point[], color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };

  const oval = (x: number, y: number, wide: number, high: number, color: string, turn = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, wide, high, turn, 0, TAU);
    ctx.fill();
  };

  /** Soft, on the side away from the sun. */
  const drawShadow = (x: number, wide: number, high: number) => {
    const visible = ctx.globalAlpha;
    ctx.globalAlpha = visible * 0.3;
    oval(x, 0.012, wide, high, colors.shade);
    ctx.globalAlpha = visible;
  };

  /** Freshly turned earth: a low mound with a few clods on it. */
  const drawSoil = (halfWidth: number, high: number, seed: number, clods = 16) => {
    ctx.fillStyle = colors.soil;
    ctx.beginPath();
    ctx.moveTo(-halfWidth, 0.012);
    ctx.bezierCurveTo(-halfWidth * 0.6, -high * 1.1, halfWidth * 0.5, -high * 1.4, halfWidth, 0.012);
    ctx.bezierCurveTo(halfWidth * 0.5, 0.034, -halfWidth * 0.5, 0.034, -halfWidth, 0.012);
    ctx.fill();
    const random = createRandom(seed);
    for (let clod = 0; clod < clods; clod += 1) {
      const x = between(random, -0.86, 0.86);
      const size = between(random, 0.004, 0.009);
      oval(x * halfWidth, -high * 0.62 * (1 - x * x) + between(random, 0, 0.022), size * 1.4, size, clod % 3 ? colors.soilLight : colors.soilDeep);
    }
  };

  const drawTree = () => {
    const { tree } = place();
    const x = tree[0] * width;
    const bend = 0.014 * wind(x, 0);

    standing(tree, () => {
      drawShadow(0.12, 0.27, 0.022);
      drawSoil(0.19, 0.036, 3);
      // The stake doesn't move, the tree beside it does.
      line([[-0.062, 0], [-0.062, -0.47]], colors.stake, 0.017);
      line([[-0.0665, -0.01], [-0.0665, -0.465]], colors.stakeLight, 0.004);

      ctx.save();
      ctx.transform(1, 0, -bend, 1, 0, 0);
      ctx.strokeStyle = colors.bark;
      for (const [low, high, thick] of [[0, 0.4, 0.02], [0.38, 0.7, 0.014], [0.68, 0.93, 0.008]] as const) {
        const [start, middle, end] = [sapling.trunkAt(low), sapling.trunkAt((low + high) / 2), sapling.trunkAt(high)];
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(...start);
        ctx.quadraticCurveTo(...middle, ...end);
        ctx.stroke();
      }
      for (const { from, bend: by, to, width: thick } of sapling.twigs) {
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.quadraticCurveTo(...by, ...to);
        ctx.stroke();
      }
      for (const { x: leafX, y, size, angle, tone, phase, opens } of sapling.leaves) {
        const open = easeOut((elapsed / GROWN_MS - opens * 0.6) / 0.4);
        if (!open) continue;
        const flutter = isStill ? 0 : 0.16 * Math.sin((elapsed / 1000) * 1.5 + phase) + bend * 5;
        oval(leafX, y, size * open, size * 0.6 * open, tone, angle + flutter);
      }
      ctx.restore();

      // The tie between them, a figure of eight.
      const trunk = sapling.trunkAt(0.36)[0] + bend * 0.36;
      line([[-0.07, -0.372], [trunk + 0.012, -0.348]], colors.tie, 0.007);
      line([[-0.07, -0.348], [trunk + 0.012, -0.372]], colors.tie, 0.007);
    });
  };

  /** A tuft with a few flowers, as it comes from the nursery. */
  const drawPlant = (seed: number, size: number, sway: number, grown: number, flower: string) => {
    const random = createRandom(seed);
    ctx.save();
    ctx.scale(size * grown, size * grown);
    for (let blade = 0; blade < 11; blade += 1) {
      const lean = (blade - 5) / 5 + between(random, -0.12, 0.12);
      const high = (1 - Math.abs(lean) * 0.42) * between(random, 0.68, 0.95);
      const tipX = lean * 0.72 + sway * 0.09 * high;
      ctx.fillStyle = blade % 3 === 0 ? colors.leafDeep : blade % 3 === 1 ? colors.leaf : colors.leafLight;
      ctx.beginPath();
      ctx.moveTo(-0.05, 0);
      ctx.quadraticCurveTo(lean * 0.22 - 0.11, -high * 0.7, tipX, -high);
      ctx.quadraticCurveTo(lean * 0.22 + 0.11, -high * 0.6, 0.05, 0);
      ctx.fill();
    }
    for (let stem = 0; stem < 4; stem += 1) {
      const lean = (stem - 1.5) * 0.3 + between(random, -0.08, 0.08);
      const high = between(random, 1.02, 1.35);
      const [x, y] = [lean + sway * 0.13 * high, -high];
      line([[lean * 0.2, -0.3], [x, y]], colors.leaf, 0.035);
      oval(x, y, 0.1, 0.085, flower);
      oval(x, y, 0.036, 0.034, colors.heart);
    }
    ctx.restore();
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
    drawSoil(length / 2 + 0.09, 0.034, 20, 60);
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
      drawPlant(40 + index, 0.082 + 0.036 * share, wind(x, index), grown, index % 3 === 1 ? colors.lupin : colors.petal);
      ctx.restore();
    }
  };

  const drawSpade = () => {
    const { spade, tall } = place();
    const tilt = 0.12;
    standing(
      spade,
      () => {
        line([[0, -0.05], [0, -0.43]], colors.handle, 0.015);
        line([[-0.004, -0.06], [-0.004, -0.42]], colors.handleLight, 0.004);
        // The grip
        ctx.lineJoin = 'round';
        line([[0, -0.425], [-0.032, -0.462], [-0.032, -0.488], [0.032, -0.488], [0.032, -0.462], [0, -0.425]], colors.handle, 0.011);
        shape([[-0.05, 0.02], [-0.052, -0.105], [-0.012, -0.112], [-0.009, -0.16], [0.009, -0.16], [0.012, -0.112], [0.052, -0.105], [0.05, 0.02]], colors.metal);
        shape([[-0.05, 0.02], [-0.052, -0.105], [-0.024, -0.11], [-0.022, 0.02]], colors.metalLight);
      },
      tilt
    );
    standing(spade, () => {
      ctx.translate(0, 0.012);
      drawSoil(0.1, 0.03, 9);
    });
    const [x, y] = footOf(spade);
    perch = [x + Math.sin(tilt) * 0.494 * tall, y - Math.cos(tilt) * 0.494 * tall];
  };

  const drawBarrow = () => {
    const { barrow } = place();
    const sway = wind(barrow[0] * width, 4);
    standing(barrow, () => {
      ctx.scale(0.56, 0.56);
      drawShadow(0.48, 0.52, 0.03);
      // The far leg and handle
      line([[0.74, -0.2], [0.79, 0.005]], colors.stake, 0.022);
      // What it carries
      for (const [x, size, seed, flower] of [[0.26, 0.2, 61, colors.petal], [0.66, 0.2, 63, colors.petal], [0.46, 0.25, 62, colors.lupin]] as const) {
        ctx.save();
        ctx.translate(x, -0.41);
        drawPlant(seed, size, sway, easeOut((elapsed - 900) / 1500), flower);
        ctx.restore();
      }
      ctx.fillStyle = colors.soil;
      ctx.beginPath();
      ctx.moveTo(0.08, -0.4);
      ctx.quadraticCurveTo(0.42, -0.5, 0.84, -0.39);
      ctx.fill();
      // The handles run from the wheel under the tray
      line([[0.13, -0.11], [0.7, -0.24], [1.1, -0.36]], colors.handle, 0.024);
      shape([[0.04, -0.43], [0.88, -0.4], [0.7, -0.185], [0.27, -0.165]], colors.tray);
      shape([[0.04, -0.43], [0.88, -0.4], [0.865, -0.375], [0.058, -0.402]], colors.trayLight);
      line([[0.6, -0.21], [0.66, 0.005]], colors.handle, 0.024);
      line([[1.02, -0.336], [1.12, -0.366]], colors.soilDeep, 0.034);
      // The wheel
      oval(0.12, -0.105, 0.108, 0.108, colors.soilDeep);
      oval(0.12, -0.105, 0.07, 0.07, colors.metalLight);
      oval(0.12, -0.105, 0.022, 0.022, colors.soilDeep);
    });
  };

  const drawCan = () => {
    const { can } = place();
    standing(can, () => {
      ctx.scale(0.17, 0.17);
      drawShadow(0.14, 0.62, 0.07);
      ctx.strokeStyle = colors.canShade;
      ctx.lineWidth = 0.055;
      ctx.beginPath();
      ctx.ellipse(0.16, -0.62, 0.36, 0.42, 0.28, -Math.PI * 0.98, Math.PI * 0.36);
      ctx.stroke();
      // Spout and rose
      shape([[-0.3, -0.2], [-0.3, -0.36], [-0.78, -0.84], [-0.84, -0.78]], colors.canShade);
      shape([[-0.92, -0.75], [-0.75, -0.92], [-0.7, -0.84], [-0.84, -0.7]], colors.can);
      shape([[-0.34, 0.01], [-0.3, -0.62], [0.32, -0.62], [0.36, 0.01]], colors.can);
      shape([[0.12, 0.01], [0.12, -0.62], [0.32, -0.62], [0.36, 0.01]], colors.canShade);
      line([[-0.31, -0.6], [0.33, -0.6]], colors.canLight, 0.04);
    });
  };

  const drawRobin = ({ near, isFlying, facing }: Robin) => {
    if (!near) return;
    const { tall } = place();
    const seconds = elapsed / 1000;
    // In from the upper left, in a shallow arc, and out the same way.
    const x = perch[0] - (1 - near) * (perch[0] + tall * 0.2);
    const y = perch[1] - (1 - near) * height * 0.34 + Math.sin(near * Math.PI) * height * 0.05;
    const breath = isStill || isFlying ? 0 : 0.02 * Math.sin(seconds * 3.4);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(tall * 0.062 * facing, tall * 0.062);
    if (!isFlying) {
      line([[-0.06, -0.2], [-0.08, 0.02]], colors.birdDeep, 0.05);
      line([[0.12, -0.2], [0.1, 0.02]], colors.birdDeep, 0.05);
    }
    ctx.translate(0, -0.62);
    ctx.rotate(isFlying ? 0.12 : -0.32);
    // Tail, body, belly, breast, head
    const flick = isStill || isFlying ? 0 : 0.22 * Math.max(0, Math.sin(seconds * 0.9)) ** 24;
    shape([[-0.42, -0.1], [-1.02, 0.1 - flick], [-1, 0.24 - flick], [-0.4, 0.16]], colors.birdDeep);
    oval(0, 0, 0.56, 0.42 + breath, colors.bird);
    oval(0.06, 0.16, 0.42, 0.27, colors.birdBelly);
    oval(0.32, -0.06, 0.31, 0.33 + breath, colors.birdBreast);
    oval(0.4, -0.4, 0.31, 0.29, colors.bird);
    oval(0.52, -0.33, 0.2, 0.2, colors.birdBreast);
    shape([[0.68, -0.43], [0.9, -0.36], [0.68, -0.31]], colors.birdDeep);
    oval(0.49, -0.45, 0.045, 0.045, colors.soilDeep);

    if (isFlying) {
      const beat = Math.sin(seconds * 34);
      shape([[-0.2, -0.16], [0.2, -0.2], [-0.12, -0.2 - beat * 0.95], [-0.5, -0.1 - beat * 0.75]], colors.birdDeep);
    } else {
      oval(-0.14, -0.02, 0.36, 0.2, colors.birdDeep, 0.22);
    }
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
    drawCan();
    ctx.globalAlpha = 1;
    drawRobin(robin.at(elapsed));
  };

  const tick = (now: number) => {
    elapsed += Math.min(now - last, MAX_STEP_MS);
    last = now;
    draw();
    frame = window.requestAnimationFrame(tick);
  };

  const play = () => {
    if (isStill || frame || !isOnScreen) return;
    last = window.performance.now();
    frame = window.requestAnimationFrame(tick);
  };

  const pause = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const comeNear = ({ offsetX, offsetY }: PointerEvent) => {
    if (Math.hypot(offsetX - perch[0], offsetY - perch[1]) < SHY * place().tall) robin.startle(elapsed);
  };

  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = Boolean(entry?.isIntersecting);
    if (isOnScreen) play();
    else pause();
  });

  const resize = new ResizeObserver(() => {
    // It has no size while the page is being left.
    if (!canvas.clientWidth || (canvas.clientWidth === width && canvas.clientHeight === height)) return;
    setUp();
    draw();
  });

  setUp();
  draw();
  visibility.observe(canvas);
  resize.observe(canvas);
  canvas.addEventListener('pointermove', comeNear);
  canvas.addEventListener('pointerdown', comeNear);

  return () => {
    pause();
    visibility.disconnect();
    resize.disconnect();
    canvas.removeEventListener('pointermove', comeNear);
    canvas.removeEventListener('pointerdown', comeNear);
  };
};
