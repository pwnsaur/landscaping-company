export type Point = readonly [x: number, y: number];

/** On a soft line (Catmull-Rom) that goes through `b` and `c`, a share `t` of the way between them. `a` and `d` are its neighbours. */
export const onCurve = ([a, b, c, d]: readonly [Point, Point, Point, Point], t: number): Point => {
  const along = (axis: 0 | 1) =>
    0.5 *
    (2 * b[axis] +
      (c[axis] - a[axis]) * t +
      (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
      (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t);
  return [along(0), along(1)];
};

type CurveOptions = {
  /** Goes on from the last point to the first. */
  isClosed?: boolean;
  /** Points for every stretch between two of the given ones. */
  parts?: number;
};

/** A flowing line through a few points. */
export const curve = (through: readonly Point[], { isClosed = false, parts = 12 }: CurveOptions = {}): Point[] => {
  const count = through.length;
  const at = (index: number) => through[isClosed ? (index + count) % count : Math.min(count - 1, Math.max(0, index))]!;
  const points: Point[] = [];

  for (let index = 0; index < (isClosed ? count : count - 1); index += 1) {
    const near = [at(index - 1), at(index), at(index + 1), at(index + 2)] as const;
    for (let part = 0; part < parts; part += 1) points.push(onCurve(near, part / parts));
  }

  points.push(isClosed ? points[0]! : at(count - 1));
  return points;
};
