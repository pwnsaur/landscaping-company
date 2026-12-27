import { isReturningVisit, shownVisit } from './pageChange/pageReturn';

/**
 * How late it is at the end of a page. Every page closes in the evening (`Horizon`), and the evening
 * moves on with the visitor: each page they haven't been to yet is an hour later, until it is dark
 * enough for lights in the windows. Kept in memory only, so a reload is a new visit.
 */
export const LAST_HOUR = 4;

const seen = new Set<string>();
/** By visit, not by page: the same page can be in the history twice, at two different hours. */
const hours = new Map<string, number>();
let latest = -1;

/**
 * The hour on this page (its address without the language). A page put back by the Back button, or
 * shown in another language, keeps the hour it had. Ask in its first render; asking twice is fine.
 */
export const hourOn = (path: string) => {
  // On the server every page is somebody's first.
  if (typeof window === 'undefined') return 0;

  const known = isReturningVisit() ? hours.get(shownVisit() ?? '') : undefined;
  if (known !== undefined) return known;
  if (!seen.has(path)) latest = Math.min(LAST_HOUR, latest + 1);
  seen.add(path);
  return latest;
};

/** Call in an effect of the page: remembers its hour for when it is put back. */
export const noteHour = (hour: number) => {
  const visit = shownVisit();
  if (visit) hours.set(visit, hour);
};
