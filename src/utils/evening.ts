import { isReturningVisit } from './pageReturn';

/**
 * How late it is at the end of a page. Every page closes in the evening (`Horizon`), and the evening
 * moves on with the visitor: each page they haven't been to yet is an hour later, until it is dark
 * enough for lights in the windows. Kept in memory only, so a reload is a new visit.
 */
export const LAST_HOUR = 4;

const hours = new Map<string, number>();
let latest = -1;

/**
 * The hour on this page (its address without the language). A page put back by the Back button, or
 * shown in another language, keeps the hour it had. Ask in its first render; asking twice is fine.
 */
export const hourOn = (path: string) => {
  // On the server every page is somebody's first.
  if (typeof window === 'undefined') return 0;

  const known = hours.get(path);
  if (known !== undefined && isReturningVisit()) return known;
  if (known === undefined) latest = Math.min(LAST_HOUR, latest + 1);
  hours.set(path, latest);
  return latest;
};
