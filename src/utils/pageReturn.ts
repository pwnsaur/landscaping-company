/**
 * The Back and Forward buttons put a page back. It should look the way the visitor left it from
 * the first frame: in the same place, nothing moving, no entrance (the meadow growing in, the
 * headline fading in) playing a second time.
 */
let page: string | undefined;
let isReturning = false;
let isRestoring = false;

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
  if (window.location.pathname === page) return;
  isReturning = true;
  holdStill();
};

if (typeof window !== 'undefined') {
  // Capture: before Next renders the page. Any press after that starts something new.
  window.addEventListener('popstate', beginRestoring, { capture: true });
  for (const press of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(press, () => { isReturning = false; }, { capture: true, passive: true });
  }
}

/** Call when a page has appeared, so a step back within it isn't taken for a return to it. */
export const notePage = () => {
  page = window.location.pathname;
};

/** Call before showing the same page in another language: it stays as it is, only the words change. */
export const keepPage = () => {
  isReturning = true;
};

/** The page being mounted was put back. Ask in its first render or mount effect, not later. */
export const isReturningVisit = () => isReturning;

/** The browser is restoring the scroll position right now: scroll events aren't the visitor's. */
export const isRestoringPage = () => isRestoring;
