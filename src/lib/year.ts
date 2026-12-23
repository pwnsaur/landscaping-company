/**
 * Where in the year the page is: 0 when the first passage is on the line, 1 when the second is, and
 * evenly in between. `middles` are the middles of the passages, from the top down.
 */
export const yearAt = (line: number, middles: number[]) => {
  const next = middles.findIndex((middle) => middle > line);
  if (next === 0 || middles.length === 0) return 0;
  if (next === -1) return middles.length - 1;

  const [before, after] = [middles[next - 1]!, middles[next]!];
  return next - 1 + (line - before) / (after - before);
};
