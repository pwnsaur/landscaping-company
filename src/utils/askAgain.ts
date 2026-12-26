/** Between one try and the next: about two minutes in all. */
const PAUSES = [2_000, 4_000, 8_000, 16_000, 32_000, 60_000];

/**
 * For what could not be fetched. Call `failed` each time it fails and `ask` is called again: after a
 * pause that grows (a phone with a bad signal never says that it was away), or as soon as the device
 * is back on the network. When the pauses are used up, only that or coming back to the tab asks once
 * more, so a file that is really gone is not asked for for ever. Nothing is asked for in a hidden tab.
 * Call `stop` when it came or is no longer needed.
 */
export const askAgain = (ask: () => void) => {
  let tries = 0;
  let isTime = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const quiet = () => {
    clearTimeout(timer);
    window.removeEventListener('online', onLine);
    document.removeEventListener('visibilitychange', goIfSeen);
  };
  const goIfSeen = () => {
    if (!isTime || document.hidden) return;
    quiet();
    ask();
  };
  const now = () => {
    isTime = true;
    goIfSeen();
  };
  const onLine = () => {
    tries = 0;
    now();
  };

  return {
    failed: () => {
      quiet();
      const pause = PAUSES[tries];
      tries += 1;
      isTime = pause === undefined;
      if (pause !== undefined) timer = setTimeout(now, pause);
      window.addEventListener('online', onLine);
      document.addEventListener('visibilitychange', goIfSeen);
    },
    stop: () => {
      quiet();
      tries = 0;
    },
  };
};
