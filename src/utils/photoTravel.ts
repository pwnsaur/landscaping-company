/**
 * A photo that is on both pages stays on the screen while everything around it changes: the main
 * photo of a project, from its card into the project's page and back out again.
 *
 * - A link was pressed: the browser shows pictures of both pages (view transitions) and
 *   `GlobalStyles` moves them, with the values worked out here.
 * - The same on an iPhone: Safari shows such pictures only down to its address bar, and the strip
 *   behind the bar turns solid meanwhile. There the pages themselves are moved, on a sheet
 *   (`openOnSheet`), and look the same.
 * - Back or Forward: the browser puts the page back at once and has no pictures of the other one. The
 *   page stands there as it was left, and the photo travels home on a sheet above it. When the
 *   browser shows the way itself (a swipe on a phone), nothing is added.
 */
import { tokens, wantsStill } from '@/design-system';

import { isIos } from './isIos';
import { isReturningVisit } from './pageReturn';
import { isInView, placeOf, px, ratioOf, wayBetween, wholePhoto } from './photoPlace';
import { bringHome, openOnSheet, type Start } from './photoSheet';

const TRAVEL_MS = parseFloat(tokens.motion.duration.portal);

/** Every photo on the page that may set off, with the name it shares with other pages. */
const carriers = new Map<HTMLElement, string>();

/** Where those in view were in the last frame before the page changed. */
let starts = new Map<string, Start>();
let isGoingBack = false;

const look = () => {
  starts = new Map();
  const element = document.querySelector('footer');
  const top = element?.getBoundingClientRect().top ?? Infinity;
  const footer = element && top < window.innerHeight ? { element, top } : undefined;
  const styles = [...document.querySelectorAll(':has(> main) > style')];
  for (const [box, name] of carriers) {
    const place = placeOf(box);
    if (!place || !isInView(place)) continue;
    const image = box.querySelector('img')!;
    const mist = image.nextElementSibling;
    starts.set(name, { box, place, image, footer, styles, mist: mist ? parseFloat(getComputedStyle(mist).opacity) : 0 });
  }
};

/** The press opens another page of this site, in this tab. */
const opensPage = ({ target, button, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) => {
  const link = target instanceof Element && target.closest<HTMLAnchorElement>('a[href]');
  if (!link || button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return false;
  const isHere = link.origin === window.location.origin && (!link.target || link.target === '_self');
  return isHere && !link.hasAttribute('download') && link.pathname !== window.location.pathname;
};

/** Longer than anyone waits for a page. */
const WATCH_MS = 10_000;
let watch = 0;

/**
 * A link was pressed: the next page may take a moment, and the visitor may scroll on meanwhile. Once
 * React begins to take the page away it is too late to look, parts of it are gone already.
 */
const watchPhotos = (press: MouseEvent) => {
  if (!opensPage(press)) return;
  isGoingBack = false;
  window.cancelAnimationFrame(watch);
  const until = performance.now() + WATCH_MS;
  const { pathname } = window.location;
  const next = () => {
    // The new page is there: whatever wanted to travel has set off.
    if (window.location.pathname !== pathname || performance.now() > until) return;
    look();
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

/** Whether the browser's own pictures of the pages are no good here, and the pages move themselves. */
export const movesPages = isIos;

let opening: { start: Start; box?: HTMLElement }[] = [];

/** Several photos may be on both pages. The first that can be seen on both is the one to follow. */
const openPages = (start: Start, box?: HTMLElement) => {
  opening.push({ start, box });
  if (opening.length > 1) return;
  // After Next.js has scrolled the new page to its place.
  queueMicrotask(() => {
    const seen = opening.find(({ start: { image }, box: to }) => {
      const place = to && placeOf(to, ratioOf(image));
      return place && isInView(place);
    });
    const { start: from, box: to } = seen ?? opening[0]!;
    opening = [];
    openOnSheet(from, to);
  });
};

/** No animations in this browser (or in tests), or none wanted: pages simply change. */
const isStill = () => !('animate' in Element.prototype) || wantsStill();

/**
 * Call in a layout effect with the element that carries a photo. Returns the clean-up. One that is
 * resting stays where it is, but a photo that comes back to it is welcome.
 */
export const carryPhoto = (name: string, box: HTMLElement, isResting: boolean) => {
  if (!isResting) carriers.set(box, name);
  const start = starts.get(name);
  if (start && start.box !== box && !isStill()) {
    window.cancelAnimationFrame(watch);
    starts.delete(name);
    // The same page in another language: only the words change.
    const isSamePage = isReturningVisit();
    if (isGoingBack) bringHome(start, box);
    else if (!isResting && movesPages()) openPages(start, isSamePage ? undefined : box);
    else if (!isResting && !isSamePage && isPageChanging()) openPortal(start, box);
  }

  return () => {
    carriers.delete(box);
  };
};
