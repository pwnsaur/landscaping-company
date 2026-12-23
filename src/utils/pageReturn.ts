/**
 * The Back and Forward buttons put a page back. It should look the way the visitor left it from
 * the first frame: in the same place, nothing moving, no entrance (the meadow growing in, the
 * headline fading in) playing a second time.
 */
let page: string | undefined;
let isReturning = false;
let isRestoring = false;

/**
 * Where the visitor was on every page of this visit. The browser remembers too, but it scrolls the
 * moment Back is pressed: if the page isn't there yet (after a reload, or when Next has to fetch it
 * again), it scrolls the old page instead and stops at its end. So `notePage` checks once the page
 * has arrived. Kept by an id in the history entry, as the same page can be in the history twice.
 */
const STORAGE_KEY = 'places';
let places: Record<string, number> = {};
let visit: string | undefined;
/** Back was pressed and the page isn't there yet: which visit it was, and the place to go to if it is known. */
let awaited: { visit?: string; top?: number } | undefined;

const visitOf = (state: unknown) => (state as { visit?: string } | null)?.visit;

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

const rememberPlace = () => {
  // Until the page is there, the browser is scrolling the wrong one.
  if (visit && !awaited) places[visit] = window.scrollY;
};

/** Gives the history entry of the page being shown an id, or finds the one it has. */
const noteVisit = () => {
  const state = window.history.state as object | null;
  visit = visitOf(state);
  if (visit) return;
  visit = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  window.history.replaceState({ ...state, visit }, '');
};

/** How long after its first frame a page that was put back settles (scroll events, state). */
const SETTLE_MS = 150;

/** Nothing moves by itself until the page about to be shown has settled. */
export const holdStill = () => {
  if (isRestoring) return;
  isRestoring = true;
  // GlobalStyles switches transitions off meanwhile.
  document.documentElement.dataset.restoring = '';
  // The new page is rendered before the next frame, however long that takes.
  window.requestAnimationFrame(() =>
    window.setTimeout(() => {
      isRestoring = false;
      delete document.documentElement.dataset.restoring;
    }, SETTLE_MS)
  );
};

const beginRestoring = () => {
  // Closing the photo viewer is also a step back, but on the same page.
  if (window.location.pathname === page) {
    // Or Back and Forward before the other page arrived: this one was never left.
    awaited = undefined;
    return;
  }
  isReturning = true;
  const returnedTo = visitOf(window.history.state);
  awaited = { visit: returnedTo, top: places[returnedTo ?? ''] };
  holdStill();
};

if (typeof window !== 'undefined') {
  readPlaces();
  window.addEventListener('scroll', rememberPlace, { passive: true });
  window.addEventListener('pagehide', storePlaces);
  // Capture: before Next renders the page. Any press after that starts something new.
  window.addEventListener('popstate', beginRestoring, { capture: true });
  for (const press of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(press, () => { isReturning = false; }, { capture: true, passive: true });
  }
}

const goBackTo = (top: number | undefined) => {
  if (top === undefined || Math.abs(window.scrollY - top) <= 1) return;
  holdStill();
  window.scrollTo(0, top);
};

/**
 * Call in a layout effect when a page has appeared: a step back within it isn't taken for a return
 * to it, and a page that was put back late still opens where the visitor left it.
 */
export const notePage = () => {
  page = window.location.pathname;
  noteVisit();

  // Another link was followed before the page arrived: this is a new page, not the one left.
  if (awaited?.visit !== visit) awaited = undefined;
  const arrived = awaited;
  if (!arrived) return;
  goBackTo(arrived.top);
  // A browser that scrolls right after this has the last word, and may have noted a wrong place.
  window.requestAnimationFrame(() => {
    if (awaited !== arrived) return;
    goBackTo(arrived.top);
    awaited = undefined;
  });
};

/** Call before showing the same page in another language: it stays as it is, only the words change. */
export const keepPage = () => {
  isReturning = true;
};

/** The page being mounted was put back. Ask in its first render or mount effect, not later. */
export const isReturningVisit = () => isReturning;

/**
 * The id of the history entry the address bar shows. While a page that was put back renders it is
 * already its own; a page opened anew has one once it has appeared (`notePage`).
 */
export const shownVisit = () => visitOf(window.history.state);

/** The browser is restoring the scroll position right now: scroll events aren't the visitor's. */
export const isRestoringPage = () => isRestoring;
