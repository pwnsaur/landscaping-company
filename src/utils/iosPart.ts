import { askAgain } from './askAgain';
import { isIos } from './isIos';
import { whenIdleAfterLoad } from './whenIdle';

/**
 * Code that only iPhones need. They fetch it once the page is idle, or at the latest when `load` is
 * called; no other browser ever does. `get` gives nothing until it is there: whoever asks does without.
 */
export const iosPart = <Part>(fetchPart: () => Promise<Part>) => {
  let part: Part | undefined;
  let isAsked = false;
  const again = askAgain(() => load());
  const load = () => {
    if (isAsked || !isIos()) return;
    isAsked = true;
    fetchPart().then(
      (loaded) => {
        part = loaded;
        again.stop();
      },
      // No network just now: asked for again when it is back, or by whoever needs it sooner.
      () => {
        isAsked = false;
        again.failed();
      }
    );
  };
  if (typeof window !== 'undefined') whenIdleAfterLoad(load);
  return { load, get: () => part };
};
