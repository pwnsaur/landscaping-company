'use client';

import { useEffect, useRef } from 'react';

import { blow } from '@/drawing/breeze';
import { usePathname } from '@/i18n/navigation';
import { isRestoringPage, isReturningVisit } from '@/utils/pageChange/pageReturn';

/** Scrolling is gathered into gusts this far apart. */
const GATHER_MS = 240;
/** Less than this share of the screen is only a nudge. */
const CALM = 0.06;
const STRONGEST = 0.6;

/** Turns the visitor's own movement through the site into wind (`drawing/breeze`). Shows nothing. */
const Breeze = () => {
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (!isReturningVisit()) blow(1);
  }, [pathname]);

  useEffect(() => {
    let from = window.scrollY;
    let page = window.location.pathname;
    let timer: number | undefined;

    const gather = () => {
      timer = undefined;
      const share = (window.scrollY - from) / window.innerHeight;
      from = window.scrollY;
      // A new page starts at the top: that is a jump, not a scroll.
      const isSamePage = page === window.location.pathname;
      page = window.location.pathname;
      if (!isSamePage || isRestoringPage() || Math.abs(share) < CALM) return;
      blow(Math.max(-STRONGEST, Math.min(STRONGEST, share)));
    };

    const scroll = () => {
      timer ??= window.setTimeout(gather, GATHER_MS);
    };

    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', scroll);
    };
  }, []);

  return null;
};

export default Breeze;
