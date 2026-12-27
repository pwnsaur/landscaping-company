/** How the photo viewer moves, and what it has to measure on the page for it. The numbers are in `geometry`. */
import { wantsStill } from '@/design-system';
import { cropOf } from '@/utils/pageChange/photoPlace';

/** Web Animations, skipped (resolved at once) for reduced motion or where unsupported. */
export const play = (
  element: HTMLElement | null,
  keyframes: Keyframe[],
  timing: KeyframeAnimationOptions
): Promise<void> => {
  if (!element || typeof element.animate !== 'function' || wantsStill()) {
    return Promise.resolve();
  }
  return element.animate(keyframes, timing).finished.then(
    () => undefined,
    () => undefined
  );
};

/** Freezes running animations where they are (into inline styles), so new ones start there. */
export const freeze = (element: HTMLElement | null) => {
  element?.getAnimations?.().forEach((animation) => {
    try {
      animation.commitStyles();
    } catch {
      // Not rendered: nothing to keep.
    }
    animation.cancel();
  });
};

const thumbnailImage = (thumbnail: HTMLElement | null) =>
  thumbnail?.querySelector('img') ?? null;

export const isOnScreen = (element: HTMLElement) => {
  const { width, top, bottom } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight;
};

/** Where a thumbnail's photo is: its image box (with hover scale), what is seen of it, its corners. */
export const measureThumbnail = (thumbnail: HTMLElement) => {
  const image = thumbnailImage(thumbnail);
  const box = thumbnail.getBoundingClientRect();
  const { cut, corner } = cropOf(thumbnail, box.width);
  return {
    image,
    photo: image?.getBoundingClientRect() ?? box,
    visible: {
      left: box.left + cut.left,
      top: box.top + cut.top,
      width: box.width - cut.left - cut.right,
      height: box.height - cut.top - cut.bottom,
    },
    radius: corner,
  };
};

/** The frame's box without any drag transform on it. */
export const restingRect = (frame: HTMLElement) => {
  const previous = frame.style.transform;
  frame.style.transform = 'none';
  const rect = frame.getBoundingClientRect();
  frame.style.transform = previous;
  return rect;
};

/** URL of the thumbnail as already shown in the grid: on screen instantly, sharpened later. */
export const loadedThumbnailSrc = (thumbnail: HTMLElement | null) => {
  const image = thumbnailImage(thumbnail);
  return image?.complete && image.naturalWidth > 0 ? image.currentSrc : undefined;
};
