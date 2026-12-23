/** One stop of the vine (see `services/Vine`): it runs straight down past a leaf, then crosses over. */
export type VineStop = {
  x: number;
  top: number;
  bottom: number;
  /** Where the leaf grows, between top and bottom. */
  leaf: number;
};

const STEPS = 48;

/** The way across to the next stop: leaves and arrives straight down. */
const crossing = (from: VineStop, to: VineStop) => {
  const height = to.top - from.bottom;
  return [
    [from.x, from.bottom],
    [from.x, from.bottom + height * 0.62],
    [to.x, from.bottom + height * 0.38],
    [to.x, to.top],
  ] as const;
};

const curveLength = ([a, b, c, d]: ReturnType<typeof crossing>) => {
  const at = (t: number, axis: 0 | 1) =>
    (1 - t) ** 3 * a[axis] + 3 * (1 - t) ** 2 * t * b[axis] + 3 * (1 - t) * t ** 2 * c[axis] + t ** 3 * d[axis];

  let length = 0;
  for (let step = 1; step <= STEPS; step += 1) {
    const [t, before] = [step / STEPS, (step - 1) / STEPS];
    length += Math.hypot(at(t, 0) - at(before, 0), at(t, 1) - at(before, 1));
  }
  return length;
};

/**
 * The vine as one line that ends in its last leaf, and how far along that line each leaf is
 * (0 to 1). Growth has to follow the length of the line, not the height of the page: a crossing is
 * wide and low, so by height it would shoot across.
 */
export const growVine = (stops: VineStop[]) => {
  let path = '';
  let length = 0;
  const reached: number[] = [];

  stops.forEach((stop, index) => {
    const next = stops[index + 1];
    if (index === 0) path = `M${stop.x} ${stop.top}`;
    reached.push(length + stop.leaf - stop.top);

    if (!next) {
      path += `V${stop.leaf}`;
      length += stop.leaf - stop.top;
      return;
    }

    const curve = crossing(stop, next);
    path += `V${stop.bottom}C${curve.slice(1).map((point) => point.join(' ')).join(' ')}`;
    length += stop.bottom - stop.top + curveLength(curve);
  });

  return { path, length, leaves: reached.map((distance) => (length ? distance / length : 0)) };
};
