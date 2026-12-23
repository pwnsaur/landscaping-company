const IDLE_FALLBACK_MS = 1200;

/** Runs once the page has loaded and the browser has nothing better to do. Returns a way to call it off. */
export const whenIdleAfterLoad = (callback: () => void) => {
  let idleId: number | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const scheduleIdle = () => {
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(callback, { timeout: 4000 });
    } else {
      timeoutId = setTimeout(callback, IDLE_FALLBACK_MS);
    }
  };

  if (document.readyState === 'complete') {
    scheduleIdle();
  } else {
    window.addEventListener('load', scheduleIdle, { once: true });
  }

  return () => {
    window.removeEventListener('load', scheduleIdle);
    if (idleId !== undefined) {
      window.cancelIdleCallback(idleId);
    }
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  };
};
