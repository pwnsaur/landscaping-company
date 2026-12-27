import { currentPlace, type Place, topOf } from './pagePlace';

/**
 * The Back and Forward buttons put a page back. It should look the way the visitor left it from
 * the first frame: in the same place, nothing moving, no entrance (the meadow growing in, the
 * headline fading in) playing a second time.
 */
let page: string | undefined;
let isReturning = false;
/** The same page again, only in another language. */
let isKept = false;
let isRestoring = false;

/**
 * Where the visitor was on every page of this visit. The browser remembers too, but it scrolls the
 * moment Back is pressed: if the page isn't there yet (after a reload, or when Next has to fetch it
 * again), it scrolls the old page instead and stops at its end. So `notePage` checks once the page
 * has arrived. Kept by an id in the history entry, as the same page can be in the history twice.
 */
const STORAGE_KEY = 'page-places';
let places: Record<string, Place> = {};
/** Back was pressed and the page isn't there yet: which visit it was. */
let awaited: { visit?: string } | undefined;

const visitOf = (state: unknown) => (state as { visit?: string } | null)?.visit;

/**
 * The id of the history entry the address bar shows. While a page that was put back renders it is
 * already its own; a page opened anew has one once it has appeared (`notePage`).
 */
export const shownVisit = () => visitOf(window.history.state);

const readPlaces = () => {
  try {
    places = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '{}') as typeof places;
  } catch {
    // Storage is blocked: places are known until the next reload.
  }
};

const storePlaces = () => {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(places));
  } catch {
    // As above.
  }
};

/** Gives the history entry of the page being shown an id, or finds the one it has. */
const noteVisit = () => {
  const known = shownVisit();
  if (known) return known;
  const visit = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  window.history.replaceState({ ...(window.history.state as object | null), visit }, '');
  return visit;
};

/** How long after its first frame a page that was put back settles (scroll events, state). */
const SETTLE_MS = 150;
const settling = { frame: 0, timer: 0 };

const starts = new Set<() => void>();
const beginVisit = () => starts.forEach((start) => start());

/**
 * What a visitor has made of a page (flowers they planted, leaves that opened for them) lasts for one
 * visit to it: `start` is called whenever another begins, also by the Back button, before the page is
 * first shown. Only the evening goes on from page to page (`evening.ts`). Returns what ends it.
 */
export const onNewVisit = (start: () => void) => {
  starts.add(start);
  return () => void starts.delete(start);
};

/** Nothing moves by itself until the page about to be shown has settled. */
export const holdStill = () => {
  isRestoring = true;
  // GlobalStyles switches transitions off meanwhile.
  document.documentElement.dataset.restoring = '';
  window.cancelAnimationFrame(settling.frame);
  window.clearTimeout(settling.timer);
  // The new page is rendered before the next frame, however long that takes.
  settling.frame = window.requestAnimationFrame(() => {
    settling.timer = window.setTimeout(settle, SETTLE_MS);
  });
};

const settle = () => {
  isRestoring = false;
  delete document.documentElement.dataset.restoring;
  // A page that is still on its way has yet to be held, and one that is watched is watched to the end.
  if (!awaited && !held?.isWatch) letGo();
  notePlace();
};

/** Scroll events come closer together than this while a page glides on after a flick. */
const PAUSE_MS = 100;
/** Longest time a page is held against a glide that can't be stopped. */
const HOLD_MS = 1500;
/**
 * How long a page out of the browser's cache is watched: Safari puts it at its top a moment after it is
 * shown. On a fast iPhone that came 42 to 87 ms after `pageshow`, in 9 tries; a slower one takes longer.
 */
const WATCH_MS = 400;
let movedAt = -Infinity;
/** Where the page stood at its last scroll event. */
let seenTop = 0;
let wheeledAt = -Infinity;
/**
 * The page before was still gliding when Back was pressed. Browsers don't end the glide: it would carry
 * the page that was put back away from its place. So that page is held until the glide is over.
 */
let held: { timer: number; frame: number; isWatch?: boolean } | undefined;

/** The page is not where the visitor put it, or may not be: nothing to remember. */
const isPlaceUnsure = () => Boolean(awaited || isRestoring || held?.isWatch);

/** iPhones can glide for a tenth of a second before the first scroll event: the place tells then. */
const isGliding = () =>
  performance.now() - movedAt < PAUSE_MS || Math.abs(window.scrollY - seenTop) > 1;

const hold = () => {
  held = { timer: window.setTimeout(letGo, HOLD_MS), frame: 0 };
  // GlobalStyles switches scrolling off meanwhile.
  document.documentElement.dataset.held = '';
};

const letGo = () => {
  if (!held) return;
  window.clearTimeout(held.timer);
  window.cancelAnimationFrame(held.frame);
  held = undefined;
  delete document.documentElement.dataset.held;
};

const goTo = (top: number) => {
  if (Math.abs(window.scrollY - top) <= 1) return;
  holdStill();
  window.scrollTo(0, top);
};

/**
 * On iPhones a jump doesn't end a glide, but a smooth scroll takes its place. It needs somewhere to go:
 * the jump ends one pixel short, and the smooth scroll does the rest.
 */
const stopAt = (top: number) => {
  holdStill();
  window.scrollTo(0, top > 0 ? top - 1 : 1);
  window.scrollTo({ top, behavior: 'smooth' });
};

/**
 * Keeps the page that was put back in its place, whatever still moves it. Looked at in every frame:
 * iPhones may take several tries, and scroll events can be late.
 */
const keepAt = (topNow: () => number, go: (top: number) => void) => {
  if (!held) return;
  window.cancelAnimationFrame(held.frame);
  const top = topNow();
  if (Math.abs(window.scrollY - top) > 1) go(top);
  held.frame = window.requestAnimationFrame(() => keepAt(topNow, go));
};

let resting = 0;

const notePlace = () => {
  // Until the page is there, the browser is scrolling the wrong one.
  if (isPlaceUnsure()) return;
  places[noteVisit()] = currentPlace();
};

const notePlaceSoon = () => {
  window.clearTimeout(resting);
  resting = window.setTimeout(notePlace, PAUSE_MS);
};

const noteScroll = () => {
  movedAt = performance.now();
  seenTop = window.scrollY;
  if (isPlaceUnsure()) return;
  // What stands there takes longer to find out: once the page rests.
  places[noteVisit()] = { top: window.scrollY };
  notePlaceSoon();
};

const beginRestoring = () => {
  // Closing the photo viewer is also a step back, but on the same page.
  if (window.location.pathname === page) {
    // Or Back and Forward before the other page arrived: this one was never left.
    awaited = undefined;
    return;
  }
  isReturning = true;
  isKept = false;
  awaited = { visit: shownVisit() };
  letGo();
  if (isGliding()) hold();
  holdStill();
};

/**
 * A whole new page was opened in between: a link that leaves the site, or any page from a tab that is
 * older than the last build. The browser takes this one out of its cache as it was, so nothing here
 * renders anew. Safari on iPhones then puts it at its top, some frames after it is shown.
 */
const returnFromCache = ({ persisted }: PageTransitionEvent) => {
  if (persisted) beginVisit();
  const place = places[shownVisit() ?? ''];
  if (!persisted || !place) return;
  isReturning = true;
  awaited = undefined;
  letGo();
  holdStill();

  // The first frames can still be laid out for the screen of the page before, one not made for phones.
  let length: number | undefined;
  let top = 0;
  const topNow = () => {
    const { scrollHeight } = document.documentElement;
    if (scrollHeight !== length) top = topOf(place);
    length = scrollHeight;
    return top;
  };
  // One last look at the end: the next frame may come too late for a jump just before it.
  const endWatch = () => {
    keepAt(topNow, goTo);
    letGo();
  };
  held = { timer: window.setTimeout(endWatch, WATCH_MS), frame: 0, isWatch: true };
  keepAt(topNow, goTo);
};

if (typeof window !== 'undefined') {
  readPlaces();
  window.addEventListener('scroll', noteScroll, { passive: true });
  window.addEventListener('resize', notePlaceSoon);
  // A phone may end a page in the background without a word.
  window.addEventListener('pagehide', storePlaces);
  window.addEventListener('pageshow', returnFromCache);
  document.addEventListener('visibilitychange', storePlaces);
  // Capture: before Next renders the page. Any press after that starts something new.
  window.addEventListener('popstate', beginRestoring, { capture: true });
  for (const press of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(press, () => { isReturning = isKept = false; letGo(); }, { capture: true, passive: true });
  }
  window.addEventListener('wheel', ({ timeStamp }) => {
    // Without a pause it is still the glide of a trackpad. No glide is held in a watch: there it is the visitor.
    if (held?.isWatch || timeStamp - wheeledAt > PAUSE_MS) letGo();
    else if (held) holdStill();
    wheeledAt = timeStamp;
  }, { capture: true, passive: true });
}

/**
 * Call in a layout effect when a page has appeared: a step back within it isn't taken for a return
 * to it, and a page that was put back late still opens where the visitor left it.
 */
export const notePage = () => {
  page = window.location.pathname;
  if (!isKept) beginVisit();
  const visit = noteVisit();
  storePlaces();

  // Another link was followed before the page arrived: this is a new page, not the one left.
  if (awaited?.visit !== visit) awaited = undefined;
  const arrived = awaited;
  const place = places[visit];
  if (!arrived || !place) {
    awaited = undefined;
    letGo();
    notePlaceSoon();
    return;
  }
  const goBack = () => {
    const top = topOf(place);
    if (!held) {
      goTo(top);
      return;
    }
    // Also when it is there already: it may only be passing by.
    stopAt(top);
    keepAt(() => top, stopAt);
  };
  goBack();
  // A browser that scrolls right after this has the last word, and may have noted a wrong place.
  window.requestAnimationFrame(() => {
    if (awaited !== arrived) return;
    goBack();
    awaited = undefined;
  });
};

/** Call before showing the same page in another language: it stays as it is, only the words change. */
export const keepPage = () => {
  isReturning = isKept = true;
};

/** The page being mounted is the one that was there, in another language. Ask when `isReturningVisit` is asked. */
export const isKeptPage = () => isKept;

/** The page being mounted was put back. Ask in its first render or mount effect, not later. */
export const isReturningVisit = () => isReturning;

/** The browser is restoring the scroll position right now: scroll events aren't the visitor's. */
export const isRestoringPage = () => isRestoring;
