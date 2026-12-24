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
