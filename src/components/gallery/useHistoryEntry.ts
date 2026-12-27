import { useCallback, useEffect, useEffectEvent, useRef } from 'react';

import { shownVisit } from '@/utils/pageChange/pageReturn';

/**
 * The Back button closes the photo viewer instead of leaving the page: while the viewer is open it has
 * an entry of its own in the history. `onBack` is called when Back has taken that entry away. Returns
 * what takes it away when the viewer closes in any other way.
 */
const useHistoryEntry = (onBack: () => void) => {
  /** Whether our entry is still on top. */
  const isOnTop = useRef(false);
  const goneBack = useEffectEvent(onBack);

  useEffect(() => {
    // Leaving our entry would make the browser scroll back to where the page was when the
    // viewer opened, undoing the scroll to the thumbnail of the photo shown last.
    const { scrollRestoration } = window.history;
    window.history.scrollRestoration = 'manual';
    if (!(window.history.state as { photoViewer?: boolean } | null)?.photoViewer) {
      // The same visit to the page, so its place on it is remembered once.
      window.history.pushState({ visit: shownVisit(), photoViewer: true }, '');
    }
    isOnTop.current = true;
    const onPopState = () => {
      isOnTop.current = false;
      goneBack();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.history.scrollRestoration = scrollRestoration;
    };
  }, []);

  return useCallback(() => {
    if (!isOnTop.current) return;
    isOnTop.current = false;
    window.history.back();
  }, []);
};

export default useHistoryEntry;
