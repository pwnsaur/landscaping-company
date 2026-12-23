import type { Point } from './camera';

/** Adds points along straight sides, so a line can be drawn little by little at an even speed. */
export const line = (corners: readonly Point[], isClosed = true, step = 0.5): Point[] => {
  const points: Point[] = [];
  const sides = isClosed ? corners.length : corners.length - 1;

  for (let side = 0; side < sides; side += 1) {
    const [fromX, fromY] = corners[side]!;
    const [toX, toY] = corners[(side + 1) % corners.length]!;
    const parts = Math.max(1, Math.round(Math.hypot(toX - fromX, toY - fromY) / step));
    for (let part = 0; part < parts; part += 1) {
      points.push([fromX + ((toX - fromX) * part) / parts, fromY + ((toY - fromY) * part) / parts]);
    }
  }

  points.push(isClosed ? corners[0]! : corners[corners.length - 1]!);
  return points;
};

/** A soft curve through the given points (Catmull-Rom). */
export const curve = (through: readonly Point[], isClosed = true, parts = 9): Point[] => {
  const count = through.length;
  const at = (index: number) =>
    through[isClosed ? (index + count) % count : Math.min(count - 1, Math.max(0, index))]!;
  const points: Point[] = [];

  for (let index = 0; index < (isClosed ? count : count - 1); index += 1) {
    const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    for (let part = 0; part < parts; part += 1) {
      const t = part / parts;
      const mix = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
      points.push([mix(0), mix(1)]);
    }
  }

  points.push(isClosed ? points[0]! : through[count - 1]!);
  return points;
};

export const circle = ([x, y]: Point, radius: number, parts = 40): Point[] =>
  Array.from({ length: parts + 1 }, (_, index) => {
    const angle = (index / parts) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
  });

/** A rectangle with softened corners. */
export const roundedRect = (left: number, front: number, right: number, back: number, radius: number): Point[] => {
  const corners = [
    [right - radius, back - radius, 0],
    [left + radius, back - radius, 1],
    [left + radius, front + radius, 2],
    [right - radius, front + radius, 3],
  ] as const;

  return line(
    corners.flatMap(([x, y, quarter]) =>
      Array.from({ length: 6 }, (_, index) => {
        const angle = ((quarter + index / 5) * Math.PI) / 2;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
      })
    )
  );
};

/** Paving slabs laid across a path, one after another. */
export const slabsAlong = (path: readonly Point[], width: number, length: number, gap: number): Point[][] => {
  const slabs: Point[][] = [];
  let walked = 0;
  let next = length / 2;

  for (let index = 1; index < path.length; index += 1) {
    const [fromX, fromY] = path[index - 1]!;
    const [toX, toY] = path[index]!;
    const side = Math.hypot(toX - fromX, toY - fromY);
    const alongX = (toX - fromX) / side;
    const alongY = (toY - fromY) / side;

    while (next <= walked + side) {
      const x = fromX + alongX * (next - walked);
      const y = fromY + alongY * (next - walked);
      const corner = (along: number, across: number): Point => [
        x + (alongX * along * length) / 2 - (alongY * across * width) / 2,
        y + (alongY * along * length) / 2 + (alongX * across * width) / 2,
      ];
      slabs.push([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]);
      next += length + gap;
    }
    walked += side;
  }

  return slabs;
};

/** Paving stones laid in rings around a point. */
export const slabsAround = ([x, y]: Point, rings: readonly (readonly [inner: number, outer: number, count: number])[]): Point[][] =>
  rings.flatMap(([inner, outer, count], ring) =>
    Array.from({ length: count }, (_, index) => {
      const from = ((index + 0.05 + ring * 0.4) / count) * Math.PI * 2;
      const to = ((index + 0.95 + ring * 0.4) / count) * Math.PI * 2;
      const on = (angle: number, radius: number): Point => [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      const middle = (from + to) / 2;
      return [on(from, inner), on(from, outer), on(middle, outer), on(to, outer), on(to, inner)];
    })
  );

export const isInside = ([x, y]: Point, shape: readonly Point[]) => {
  let inside = false;
  for (let index = 0, previous = shape.length - 1; index < shape.length; previous = index, index += 1) {
    const [aX, aY] = shape[index]!;
    const [bX, bY] = shape[previous]!;
    if (aY > y !== bY > y && x < ((bX - aX) * (y - aY)) / (bY - aY) + aX) inside = !inside;
  }
  return inside;
};
