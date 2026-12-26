/**
 * Which file of a photo has already been on screen. A page that opens with the same photo shows
 * that file at once and swaps in its own, larger one when it arrives, so a photo that was just
 * pressed never turns into an empty frame.
 */
const files = new Map<string, { url: string; width: number }>();

/**
 * Which photos were on screen before the page was reloaded. The browser still has their files, only
 * not at hand: on a page put back they have to be asked for at once to be there in time.
 */
const STORAGE_KEY = 'shown-photos';
let earlier = new Set<string>();

const readEarlier = () => {
  try {
    earlier = new Set(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '[]') as string[]);
  } catch {
    // Storage is blocked: photos are known until the next reload.
  }
};

const storeShown = () => {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set([...earlier, ...files.keys()])]));
  } catch {
    // As above.
  }
};

if (typeof window !== 'undefined') {
  readEarlier();
  window.addEventListener('pagehide', storeShown);
  // A phone may end a page in the background without a word.
  document.addEventListener('visibilitychange', storeShown);
}

/** Call when a photo has loaded. `src` is its original address, the same in every size. */
export const noteShown = (src: string, { currentSrc, naturalWidth }: HTMLImageElement) => {
  if (!currentSrc || naturalWidth <= (files.get(src)?.width ?? 0)) return;
  files.set(src, { url: currentSrc, width: naturalWidth });
};

/** The largest file seen so far. Nothing on the first page of a visit, so server and browser agree. */
export const shownFile = (src: string) => files.get(src)?.url;

/** It has been on screen in this visit, also before a reload. */
export const wasShown = (src: string) => files.has(src) || earlier.has(src);
