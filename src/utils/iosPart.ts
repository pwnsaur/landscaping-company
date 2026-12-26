import { isIos } from './isIos';
import { whenIdleAfterLoad } from './whenIdle';

/**
 * Code that only iPhones need. They fetch it once the page is idle, or at the latest when `load` is
 * called; no other browser ever does. `get` gives nothing until it is there: whoever asks does without.
 */
export const iosPart = <Part>(fetchPart: () => Promise<Part>) => {
  let part: Part | undefined;
  let isAsked = false;
  const load = () => {
    if (isAsked || !isIos()) return;
    isAsked = true;
    fetchPart().then(
      (loaded) => { part = loaded; },
      // No network just now: whoever needs it next asks again.
      () => { isAsked = false; }
    );
  };
  if (typeof window !== 'undefined') whenIdleAfterLoad(load);
  return { load, get: () => part };
};
