'use client';

import { useEffect } from 'react';

/**
 * Clicking a link to the page you're already on (nav item, logo, footer link, button)
 * scrolls back to the top. Next treats it as a no-op otherwise.
 *
 * Listens on `window` in the capture phase so it runs before `next/link`, which skips
 * its own navigation when the click is already `defaultPrevented`. Links with a hash,
 * a different query, a target or a download attribute keep their normal behaviour.
 * Smoothness comes from `scroll-behavior` in GlobalStyles (off for reduced motion).
 */
const SamePageLinkScroll = () => {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;

      if (
        !(anchor instanceof HTMLAnchorElement) ||
        (anchor.target && anchor.target !== '_self') ||
        anchor.hasAttribute('download')
      ) {
        return;
      }

      const url = new URL(anchor.href);
      const { origin, pathname, search } = window.location;

      if (url.origin !== origin || url.pathname !== pathname || url.search !== search || url.hash) {
        return;
      }

      event.preventDefault();
      window.scrollTo({ top: 0 });
    };

    window.addEventListener('click', handleClick, { capture: true });

    return () => window.removeEventListener('click', handleClick, { capture: true });
  }, []);

  return null;
};

export default SamePageLinkScroll;
