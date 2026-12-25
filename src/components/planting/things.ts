import { tokens } from '@/design-system';
import { between, createRandom } from '@/drawing/random';

import type { Brush } from './brush';

const colors = tokens.color.planting;

/** What stands about while a garden is being made. Each is drawn around its own foot at 0,0, in heights of the tree. */
export const createThings = (ctx: CanvasRenderingContext2D, { line, shape, oval, perennial }: Brush) => {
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

  /** Leaning, with its blade in the ground. */
  const drawSpade = () => {
    line([[0, -0.05], [0, -0.43]], colors.handle, 0.015);
    line([[-0.004, -0.06], [-0.004, -0.42]], colors.handleLight, 0.004);
    // The grip
    ctx.lineJoin = 'round';
    line([[0, -0.425], [-0.032, -0.462], [-0.032, -0.488], [0.032, -0.488], [0.032, -0.462], [0, -0.425]], colors.handle, 0.011);
    shape([[-0.05, 0.02], [-0.052, -0.105], [-0.012, -0.112], [-0.009, -0.16], [0.009, -0.16], [0.012, -0.112], [0.052, -0.105], [0.05, 0.02]], colors.metal);
    shape([[-0.05, 0.02], [-0.052, -0.105], [-0.024, -0.11], [-0.022, 0.02]], colors.metalLight);
  };

  /** With three plants in it that have just come: `grown` 0 to 1. */
  const drawBarrow = (sway: number, grown: number) => {
    ctx.scale(0.56, 0.56);
    drawShadow(0.48, 0.52, 0.03);
    // The far leg and handle
    line([[0.74, -0.2], [0.79, 0.005]], colors.stake, 0.022);
    // What it carries
    for (const [x, size, seed, flower] of [[0.26, 0.2, 61, colors.petal], [0.66, 0.2, 63, colors.petal], [0.46, 0.25, 62, colors.lupin]] as const) {
      ctx.save();
      ctx.translate(x, -0.41);
      perennial(seed, size, sway, grown, flower);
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
  };

  const drawCan = () => {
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
  };

  return { drawShadow, drawSoil, drawSpade, drawBarrow, drawCan };
};
