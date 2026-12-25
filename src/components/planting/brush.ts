import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';
import { TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

const colors = tokens.color.planting;

/** The few strokes this scene is made of. */
export const createBrush = (ctx: CanvasRenderingContext2D) => {
  const trace = (points: readonly Point[]) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };

  const line = (points: readonly Point[], color: string, thick: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    trace(points);
    ctx.stroke();
  };

  const shape = (points: readonly Point[], color: string) => {
    ctx.fillStyle = color;
    trace(points);
    ctx.fill();
  };

  const oval = (x: number, y: number, wide: number, high: number, color: string, turn = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, wide, high, turn, 0, TAU);
    ctx.fill();
  };

  /** A tuft with a few flowers, as it comes from the nursery. */
  const perennial = (seed: number, size: number, sway: number, grown: number, flower: string) => {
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

  return { line, shape, oval, perennial };
};

export type Brush = ReturnType<typeof createBrush>;
