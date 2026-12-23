/** Where a project stands on the projects page (see `ProjectWalk`). */
export type WalkPlace =
  /** On its own, with room on both sides. */
  | 'clearing'
  /** Two side by side at different heights, the larger one on the right. */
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
 * other way round. Ends evenly, however many there are.
 */
export const walkPlaces = (total: number): WalkPlace[] => {
  const places: WalkPlace[] = [];
  let pairs = 0;

  while (places.length < total) {
    // Two left over stand together instead of one after the other.
    if (total - places.length !== 2) places.push('clearing');
    if (total - places.length >= 2) {
      places.push(...PAIRS[pairs % 2]!);
      pairs += 1;
    }
  }

  return places;
};
