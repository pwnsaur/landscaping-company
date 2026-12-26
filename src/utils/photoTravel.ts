/**
 * A photo that is on both pages stays on the screen while everything around it changes: the main
 * photo of a project, from its card into the project's page and back out again.
 *
 * - A link was pressed: the browser shows pictures of both pages (view transitions) and
 *   `GlobalStyles` moves them, with the values worked out here.
 * - The same on an iPhone: Safari shows such pictures only down to its address bar, and the strip
 *   behind the bar turns solid meanwhile. There the pages themselves are moved, on a sheet
 *   (`pageSheet`), and look the same. Until that code is there the page simply changes.
 * - Back or Forward: the browser puts the page back at once and has no pictures of the other one. The
 *   page stands there as it was left, and the photo travels home on a sheet above it. When the
 *   browser shows the way itself (a swipe on a phone), nothing is added.
 */
import { tokens, wantsStill } from '@/design-system';

import { iosPart } from './iosPart';
import { isIos } from './isIos';
import { isReturningVisit } from './pageReturn';
import { isInView, placeOf, px, ratioOf, wayBetween, wholePhoto } from './photoPlace';
import { bringHome, type Start } from './photoSheet';

const TRAVEL_MS = parseFloat(tokens.motion.duration.portal);

/** Whether the browser's own pictures of the pages are no good here, and the pages move themselves. */
export const movesPages = isIos;
const pages = iosPart(() => import('./pageSheet'));

/**
 * Every photo on the page that shares a name with one on another page. A resting one sets off only when
 * its own link is pressed.
 */
const carriers = new Map<HTMLElement, { name: string; isResting: boolean }>();

/** Where those in view were in the last frame before the page changed. */
let starts = new Map<string, Start>();
let isGoingBack = false;

const look = (pressed?: HTMLAnchorElement | null) => {
  starts = new Map();
  for (const [box, { name, isResting }] of carriers) {
    if (isResting && !pressed?.contains(box)) continue;
    const place = placeOf(box);
    if (place && isInView(place)) starts.set(name, { box, place, image: box.querySelector('img')! });
  }
};

const linkOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;

/** A press on this link opens another page of this site, in this tab. */
const opensPage = (link: HTMLAnchorElement | null, { button, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) => {
  if (!link || button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return false;
  const isHere = link.origin === window.location.origin && (!link.target || link.target === '_self');
  return isHere && !link.hasAttribute('download') && link.pathname !== window.location.pathname;
};

/** Longer than anyone waits for a page. */
const WATCH_MS = 10_000;
let watch = 0;

/**
 * A link was pressed: the next page may take a moment, and the visitor may scroll on meanwhile. Once
 * React begins to take the page away it is too late to look, parts of it are gone already. The first look
 * is at the press itself: a page that was open before can be there again before the next frame.
 */
const watchPhotos = (press: MouseEvent) => {
  const link = linkOf(press.target);
  if (!opensPage(link, press)) return;
  isGoingBack = false;
  pages.load();
  window.cancelAnimationFrame(watch);
  const until = performance.now() + WATCH_MS;
  const { pathname } = window.location;
  const next = () => {
    // The new page is there: whatever wanted to travel has set off.
    if (window.location.pathname !== pathname || performance.now() > until) return;
    look(link);
    pages.get()?.seePage(starts.values());
    watch = window.requestAnimationFrame(next);
  };
  next();
};

const noteReturn = (event: PopStateEvent) => {
  window.cancelAnimationFrame(watch);
  isGoingBack = event.hasUAVisualTransition === false;
  look();
};

if (typeof window !== 'undefined') {
  document.addEventListener('click', watchPhotos, { capture: true });
  // Capture: before Next renders the page.
  window.addEventListener('popstate', noteReturn, { capture: true });
}

const isPageChanging = () => {
  try {
    return document.documentElement.matches(':active-view-transition');
  } catch {
    // The browser doesn't know the selector: nothing travels.
    return false;
  }
};

/** Not every browser says which transition is running. Then it is given ample time. */
const whenArrived = async () => {
  const { activeViewTransition } = document as { activeViewTransition?: ViewTransition | null };
  await (activeViewTransition?.finished.catch(() => undefined) ??
    new Promise((resolve) => { window.setTimeout(resolve, TRAVEL_MS * 2); }));
};

const still = (values: Record<string, string>) =>
  Object.fromEntries(Object.entries(values).map(([property, value]) => [property, [value, value]]));

/**
 * On its way the photo is clipped by the moving frame (`portal-frame` in GlobalStyles). Clipped by its
 * own as well, it would leave the corners of the other shape empty. Ends just before it lands.
 */
const showWhole = (image: HTMLImageElement, ratio: number) => {
  const { offsetWidth: width, offsetHeight: height } = image;
  const whole = wholePhoto({ left: 0, top: 0, width, height }, ratio);
  const timing = { duration: TRAVEL_MS - 20 };
  image.parentElement!.animate(still({ clipPath: 'none', overflow: 'visible' }), timing);
  image.animate(
    still({
      inset: 'auto',
      left: px(whole.left),
      top: px(whole.top),
      width: px(whole.width),
      height: px(whole.height),
      maxWidth: 'none',
    }),
    timing
  );
};

const openPortal = ({ place, image }: Start, box: HTMLElement) => {
  const root = document.documentElement;
  // React leaves the page around the photo out of a view transition, unless it is named here.
  root.style.viewTransitionName = 'root';
  void whenArrived().then(() => {
    delete root.dataset.portal;
    root.style.viewTransitionName = '';
  });

  // After Next.js has scrolled the new page to its place.
  queueMicrotask(() => {
    const ratio = ratioOf(image);
    const to = placeOf(box, ratio);
    if (!to || !isInView(to)) return;
    for (const [property, value] of Object.entries(wayBetween(place, to))) {
      root.style.setProperty(property, value);
    }
    root.dataset.portal = '';
    showWhole(box.querySelector('img')!, ratio);
  });
};

/** No animations in this browser (or in tests), or none wanted: pages simply change. */
const isStill = () => !('animate' in Element.prototype) || wantsStill();

/**
 * Call in a layout effect with the element that carries a photo. Returns the clean-up. One that is
 * resting stays where it is, but a photo that comes back to it is welcome.
 */
export const carryPhoto = (name: string, box: HTMLElement, isResting: boolean) => {
  carriers.set(box, { name, isResting });
  const leave = () => { carriers.delete(box); };
  const start = starts.get(name);
  if (start && start.box !== box && !isStill()) {
    window.cancelAnimationFrame(watch);
    starts.delete(name);
    // The same page in another language: only the words change.
    const isSamePage = isReturningVisit();
    if (isGoingBack) bringHome(start, box);
    else if (isResting || isSamePage) return leave;
    else if (movesPages()) pages.get()?.openPages(start, box);
    else if (isPageChanging()) openPortal(start, box);
  }

  return leave;
};
