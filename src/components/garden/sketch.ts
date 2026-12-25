import { tokens } from '@/design-system';
import type { Point } from '@/drawing/curve';

import type { Camera } from './camera';

const { garden } = tokens.color;

export type Corner = readonly [x: number, y: number, z: number];

/** The few ways everything in the garden is drawn: in metres, through the camera. */
export const createSketch = (ctx: CanvasRenderingContext2D, camera: Camera) => {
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

  /** A flat side of something upright, with its edge if `stroke` is above 0. */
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

  return { ctx, camera, tracePath, fillShape, pencil, glow, face };
};

export type Sketch = ReturnType<typeof createSketch>;
