'use client';

import { useEffect, useRef } from 'react';

/** The dark sections at the lower edge of the screen right now. */
const atEdge = new Set<Element>();

const colourPage = () => {
  document.documentElement.toggleAttribute('data-ground', atEdge.size > 0);
};

/**
 * For the footer: while it is at the lower edge of the screen, the page itself is dark too
 * (`data-ground` in GlobalStyles), because phones show that colour past the end of the page. Not
 * for dark sections in between: iPhones would paint their address bar with it. Not a CSS scroll animation: iPhones before iOS 26 don't have
 * those. Stands directly inside the section and shows nothing.
 */
const Ground = () => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = ref.current?.parentElement;
    if (!section || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) atEdge.add(section);
        else atEdge.delete(section);
        colourPage();
      },
      // The lowest quarter of the screen: what follows a dark section (`Daybreak`) starts dark too.
      { rootMargin: '-75% 0px 0px 0px' }
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      atEdge.delete(section);
      colourPage();
    };
  }, []);

  return <span ref={ref} hidden />;
};

export default Ground;
