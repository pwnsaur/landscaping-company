/**
 * Which file of a photo has already been on screen. A page that opens with the same photo shows
 * that file at once and swaps in its own, larger one when it arrives, so a photo that was just
 * pressed never turns into an empty frame.
 */
const files = new Map<string, { url: string; width: number }>();

/** Call when a photo has loaded. `src` is its original address, the same in every size. */
export const noteShown = (src: string, { currentSrc, naturalWidth }: HTMLImageElement) => {
  if (!currentSrc || naturalWidth <= (files.get(src)?.width ?? 0)) return;
  files.set(src, { url: currentSrc, width: naturalWidth });
};

/** The largest file seen so far. Nothing on the first page of a visit, so server and browser agree. */
export const shownFile = (src: string) => files.get(src)?.url;

let pressed: string | undefined;

/** Call when a card is pressed: its photo is about to travel to the page it opens, if it is in view. */
export const notePressed = (src: string, image: HTMLImageElement | null) => {
  const { top = 0, bottom = 0 } = image?.getBoundingClientRect() ?? {};
  pressed = bottom > 0 && top < window.innerHeight ? src : undefined;
};

/** This photo is on its way here from the card that was pressed. Ask in a layout effect. */
export const isArriving = (src: string) => {
  if (pressed !== src) return false;
  pressed = undefined;
  try {
    return document.documentElement.matches(':active-view-transition');
  } catch {
    // The browser doesn't know the selector: nothing travels.
    return false;
  }
};
