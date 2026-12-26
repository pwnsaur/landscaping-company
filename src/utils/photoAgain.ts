import { askAgain } from './askAgain';

/** One see-through pixel. */
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/**
 * A browser never asks again for a photo that could not be fetched. This does, and until the photo is
 * there it keeps the browser's mark for a broken picture off the preview. Returns what stops it; can
 * be the `ref` of an image.
 */
export const keepAskingForPhoto = (image: HTMLImageElement | null) => {
  if (!image) return;
  const again = askAgain(() => {
    const files = image.srcset;
    // Named the same files again, Safari repeats its error without asking. Something else in between makes it ask.
    image.srcset = NOTHING;
    image.srcset = files;
  });
  const onError = () => {
    image.style.content = `url("${NOTHING}")`;
    again.failed();
  };
  const onLoad = () => {
    image.style.content = '';
    again.stop();
  };
  image.addEventListener('error', onError);
  image.addEventListener('load', onLoad);
  // Failed before the page's scripts were there.
  if (image.complete && image.currentSrc && !image.naturalWidth) onError();

  return () => {
    image.removeEventListener('error', onError);
    image.removeEventListener('load', onLoad);
    again.stop();
  };
};
