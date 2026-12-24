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

/** The smallest part of the page that lay across the visitor's line of sight, and how far through it they were. */
type Landmark = { path: number[]; share: number };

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
    if (!element) break;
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

  return Math.max(0, Math.round(window.scrollY + rect.top + rect.height * landmark.share - lineOfSight()));
};
