/** What a visitor meets at one point of the projects page (see `ProjectWalk`). */
export type WalkPlace =
  /** A view on its own, from edge to edge, with grass in front of it. */
  | 'vista'
  /** One photo with room on both sides. */
  | 'clearing'
  /** A small one and a large one, side by side at different heights. */
  | 'nook'
  | 'lawn'
  /** The same the other way round. */
  | 'terrace'
  | 'corner';

const PAIRS = [
  ['nook', 'lawn'],
  ['terrace', 'corner'],
] as const;

/**
 * The rhythm of a walk past `total` projects: one alone, two together, one alone, two together the
 * other way round. The ones alone are vistas and clearings in turn; a short walk (one category)
 * has no vistas. Ends evenly, however many there are.
 */
export const walkPlaces = (total: number, { withVistas = true } = {}): WalkPlace[] => {
  const places: WalkPlace[] = [];
  let alone = 0;
  let pairs = 0;

  while (places.length < total) {
    const left = total - places.length;
    // Two left over stand together instead of one after the other.
    if (left !== 2) {
      places.push(withVistas && alone % 2 === 0 ? 'vista' : 'clearing');
      alone += 1;
    }
    if (total - places.length >= 2) {
      places.push(...PAIRS[pairs % 2]!);
      pairs += 1;
    }
  }

  return places;
};
