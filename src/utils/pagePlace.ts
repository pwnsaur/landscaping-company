/**
 * A place on a page: how far down it is, and what stood there. A number of pixels is only right while
 * the page is laid out the same. A phone that was turned meanwhile, a window made wider or the longer
 * words of another language move everything, and then what the visitor was looking at is what counts.
 */
export type Place = {
  top: number;
  /** How long the page was: the same length means the same layout. */
  height?: number;
  landmark?: Landmark;
};

/**
 * The smallest part of the page that lay across the visitor's line of sight, and how far through it
 * they were. Between two parts it is the nearer one, and `gap` is how far below its edge they were.
 */
type Landmark = { path: number[]; share: number; gap?: number };

/** Where on the screen people look, from its top. */
const LINE_OF_SIGHT = 0.4;

const pageLength = () => document.documentElement.scrollHeight;
const lineOfSight = () => window.innerHeight * LINE_OF_SIGHT;

/** What can be seen. `<style>` tags come and go beside the elements, so they don't count. */
const partsOf = (element: Element) =>
  [...element.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && !child.matches('style, script, template')
  );

/** A part that is held in place or lies over the page says nothing about where on the page the visitor is. */
const movesWithPage = (part: Element) => !['sticky', 'fixed', 'absolute'].includes(getComputedStyle(part).position);

/** The line of sight fell between two parts: the edge that is closer to it, if any is on the screen. */
const nearestOf = (parts: HTMLElement[], path: number[], line: number): Landmark | undefined => {
  let nearest: Landmark | undefined;
  parts.forEach((part, index) => {
    const { top, bottom, height } = part.getBoundingClientRect();
    if (!height || bottom <= 0 || top >= window.innerHeight || !movesWithPage(part)) return;
    const share = top > line ? 0 : 1;
    const gap = line - (share ? bottom : top);
    if (Math.abs(gap) < Math.abs(nearest?.gap ?? Infinity)) nearest = { path: [...path, index], share, gap };
  });
  return nearest;
};

const findLandmark = (): Landmark | undefined => {
  const line = lineOfSight();
  const path: number[] = [];
  let landmark: Landmark | undefined;
  let element: HTMLElement | null | undefined = document.querySelector('main');

  while (element) {
    const parts = partsOf(element);
    const index = parts.findIndex((part) => {
      const { top, bottom } = part.getBoundingClientRect();
      return top <= line && bottom > line && movesWithPage(part);
    });
    element = parts[index];
    if (!element) return nearestOf(parts, path, line) ?? landmark;
    path.push(index);
    const { top, height } = element.getBoundingClientRect();
    landmark = { path: [...path], share: (line - top) / height };
  }

  return landmark;
};

/** Where the visitor is now. */
export const currentPlace = (): Place => ({
  top: window.scrollY,
  height: pageLength(),
  landmark: findLandmark(),
});

/** How far down to go on the page as it is now to be at that place again. */
export const topOf = ({ top, height, landmark }: Place) => {
  if (!landmark || top <= 0 || height === pageLength()) return top;

  const element = landmark.path.reduce<Element | undefined>(
    (parent, index) => parent && partsOf(parent)[index],
    document.querySelector('main') ?? undefined
  );
  const rect = element?.getBoundingClientRect();
  if (!rect?.height) return top;

  return Math.max(0, Math.round(window.scrollY + rect.top + rect.height * landmark.share + (landmark.gap ?? 0) - lineOfSight()));
};
