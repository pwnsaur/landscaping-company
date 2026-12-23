import { tokens } from '@/design-system';
import type { Point } from '@/drawing/brush';
import type { Random } from '@/drawing/random';
import { between } from '@/drawing/random';

const colors = tokens.color.craft;

/** Strokes of a fine pen and washes of watercolour: what all the craft drawings are made of. */
type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
/** The width of a fine pen line. */
export const FINE = 0.0052;

export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** A flowing line through a few points. */
export const curve = (knots: readonly Point[], steps = 12): Point[] => {
  const at = (index: number) => knots[Math.min(knots.length - 1, Math.max(0, index))]!;
  const points: Point[] = [];
  for (let index = 0; index < knots.length - 1; index += 1) {
    const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    for (let part = 0; part < steps; part += 1) {
      const t = part / steps;
      const along = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3);
      points.push([along(0), along(1)]);
    }
  }
  return [...points, at(knots.length - 1)];
};

/** Where a line is after `share` of its length, and which way it goes there. */
export const placeOn = (points: readonly Point[], share: number) => {
  const reached = Math.min(1, Math.max(0, share)) * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(reached));
  const [from, to] = [points[index]!, points[index + 1]!];
  const part = reached - index;
  return {
    x: mix(from[0], to[0], part),
    y: mix(from[1], to[1], part),
    angle: Math.atan2(to[1] - from[1], to[0] - from[0]),
  };
};

/** The beginning of a line, as far as the pen has come. */
export const upTo = (points: readonly Point[], share: number): Point[] => {
  if (share >= 1) return [...points];
  const { x, y } = placeOn(points, share);
  return [...points.slice(0, Math.floor(share * (points.length - 1)) + 1), [x, y]];
};

const traceClosed = (ctx: Ctx, points: readonly Point[]) => {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

/** A line that gets thicker and thinner under the hand. `thickAt` gets the share of the way. */
export const pen = (ctx: Ctx, points: readonly Point[], color: string | CanvasGradient, thickAt: (share: number) => number) => {
  if (points.length < 2) return;
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach(([x, y], index) => {
    const before = points[Math.max(0, index - 1)]!;
    const after = points[Math.min(points.length - 1, index + 1)]!;
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dy) || 1;
    const half = thickAt(index / (points.length - 1)) / 2;
    left.push([x - (dy / long) * half, y + (dx / long) * half]);
    right.push([x + (dy / long) * half, y - (dx / long) * half]);
  });
  ctx.fillStyle = color;
  traceClosed(ctx, [...left, ...right.reverse()]);
  ctx.fill();
};

/** A patch of thin colour, a little darker at its edge, where the water dried last. */
export const wash = (ctx: Ctx, points: readonly Point[], color: string | CanvasGradient, strength: number, edge = 0.5) => {
  const visible = ctx.globalAlpha;
  traceClosed(ctx, points);
  ctx.globalAlpha = visible * strength;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = visible * strength * edge;
  ctx.strokeStyle = color;
  ctx.lineWidth = FINE;
  ctx.stroke();
  ctx.globalAlpha = visible;
};

/** A soft spot of colour without an edge. */
export const haze = (ctx: Ctx, x: number, y: number, wide: number, high: number, color: string, strength: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(wide, high);
  const spot = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  const see = (share: number) => `${color}${Math.round(share * 255).toString(16).padStart(2, '0')}`;
  spot.addColorStop(0, see(strength));
  spot.addColorStop(0.45, see(strength * 0.6));
  spot.addColorStop(1, see(0));
  ctx.fillStyle = spot;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
};

/** An uneven round: a stone, a blot. Radius about 1. */
export const roundish = (random: Random, uneven = 0.08, count = 40): Point[] => {
  const waves = [2, 3, 5].map((turns) => ({ turns, shift: random() * TAU, much: between(random, 0.4, 1) * (uneven / Math.sqrt(turns / 2)) }));
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TAU;
    const far = 1 + waves.reduce((sum, { turns, shift, much }) => sum + much * Math.sin(angle * turns + shift), 0);
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
};

type LeafLook = {
  tone: string;
  /** 0 is folded along its middle, 1 is flat. */
  open?: number;
  /** How far it curls to one side, in lengths. */
  curl?: number;
  veins?: number;
  strength?: number;
};

/** A leaf from its foot at x,y: two halves of a wash, one in the light, with a fine rib between them. */
export const leaf = (
  ctx: Ctx,
  x: number,
  y: number,
  angle: number,
  long: number,
  wide: number,
  { tone, open = 1, curl = 0.12, veins = 4, strength = 0.62 }: LeafLook
) => {
  if (long < 0.004) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(long, long);
  const half = (wide / long / 2) * open;
  const rib = (t: number): Point => [t, curl * t * t];
  const side = (which: number, share: number) =>
    Array.from({ length: 15 }, (_, index): Point => {
      const t = index / 14;
      const [rx, ry] = rib(t);
      // Widest before the middle, drawn out to a tip.
      return [rx, ry + which * half * share * Math.sin(Math.PI * t ** 0.78) ** 0.9 * (1 - 0.25 * t)];
    });
  const middle = Array.from({ length: 15 }, (_, index) => rib(1 - index / 14));
  const visible = ctx.globalAlpha;
  for (const [which, share, much] of [[-1, 1, 0.78], [1, 0.86, 1]] as const) {
    traceClosed(ctx, [...side(which, share), ...middle]);
    const across = ctx.createLinearGradient(0, 0, 1, 0);
    across.addColorStop(0, tone);
    across.addColorStop(1, `${tone}99`);
    ctx.fillStyle = across;
    ctx.globalAlpha = visible * strength * much;
    ctx.fill();
  }
  ctx.lineWidth = FINE / long;
  ctx.strokeStyle = colors.ink;
  ctx.globalAlpha = visible * 0.42;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0.5, 0, ...rib(0.96));
  ctx.stroke();
  if (open > 0.5 && veins) {
    ctx.lineWidth = (FINE * 0.6) / long;
    ctx.globalAlpha = visible * 0.24 * (open - 0.5) * 2;
    ctx.beginPath();
    for (let index = 1; index <= veins; index += 1) {
      const t = index / (veins + 1.6);
      const [rx, ry] = rib(t);
      for (const which of [-1, 1]) {
        ctx.moveTo(rx, ry);
        // Towards the edge, but never over it
        const reach = Math.min(0.96, t + 0.15);
        const edge = half * 0.72 * Math.sin(Math.PI * reach ** 0.78) ** 0.9 * (1 - 0.25 * reach);
        ctx.quadraticCurveTo(rx + 0.07, ry + which * edge * 0.5, reach, rib(reach)[1] + which * edge);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
};

/** A tuft of tired grass, as it stands where nobody looks after the place. `there` 1 is all of it, 0 is nothing. */
export const dryTuft = (ctx: Ctx, random: Random, x: number, y: number, size: number, there: number, count = 7) => {
  for (let index = 0; index < count; index += 1) {
    const lean = between(random, -1, 1);
    const tall = size * between(random, 0.45, 1) * there;
    const kink = between(random, 0.5, 0.8);
    const tone = random() < 0.4 ? colors.stoneShade : random() < 0.6 ? colors.stone : colors.grassFar;
    const foot = x + lean * size * 0.16;
    ctx.globalAlpha = 0.75 * there;
    // Some of it is broken and hangs
    const tip: Point = [foot + lean * tall * 0.85, y - tall * (random() < 0.35 ? kink * 0.7 : 1)];
    pen(ctx, curve([[foot, y], [foot + lean * tall * 0.25, y - tall * kink], tip], 5), tone, (t) => Math.max(0.004, size * 0.055) * (1 - t * 0.8));
  }
  ctx.globalAlpha = 1;
};

/**
 * The line the drawings stand on. It comes in from the side of the words and goes out on the other
 * side, at the same height on every page: one line runs through all of our work.
 */
export const groundLine = (ctx: Ctx, y: number, share: number, strength = 0.55) => {
  if (!share) return;
  const fade = ctx.createLinearGradient(-1, 0, 1, 0);
  const see = (much: number) => `${colors.ink}${Math.round(much * 255).toString(16).padStart(2, '0')}`;
  fade.addColorStop(0, see(0));
  fade.addColorStop(0.3, see(strength));
  fade.addColorStop(0.7, see(strength));
  fade.addColorStop(1, see(0));
  const points = Array.from({ length: 61 }, (_, index): Point => {
    const x = -1 + index / 30;
    return [x, y + 0.008 * Math.sin(x * 3.1) + 0.003 * Math.sin(x * 9 + 1)];
  });
  pen(ctx, upTo(points, share), fade, (t) => FINE * (0.8 + 0.35 * Math.sin(t * 17)));
};
