import { useLayoutEffect } from 'react';

type UseBodyScrollLockOptions = {
  reserveScrollbarGap?: boolean;
};

/**
 * Stops the page from scrolling while `locked` (dialogs, drawers), keeping the scrollbar's
 * space so nothing shifts. Applied before paint, so overlays measure the final layout.
 */
const useBodyScrollLock = (
  locked: boolean,
  { reserveScrollbarGap = true }: UseBodyScrollLockOptions = {}
) => {
  useLayoutEffect(() => {
    if (!locked || typeof window === 'undefined') {
      return;
    }

    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    // Measure before hiding overflow: afterwards the scrollbar is gone and reads as 0.
    // (A document without layout, as in tests, has no width to measure.)
    const scrollbarWidth =
      documentElement.clientWidth > 0 ? window.innerWidth - documentElement.clientWidth : 0;

    body.style.overflow = 'hidden';

    if (reserveScrollbarGap) {
      if (scrollbarWidth > 0) {
        const computedPaddingRight = Number.parseFloat(
          window.getComputedStyle(body).paddingRight
        );
        const nextPaddingRight = (Number.isNaN(computedPaddingRight) ? 0 : computedPaddingRight) + scrollbarWidth;

        body.style.paddingRight = `${nextPaddingRight}px`;
      }
    }

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, [locked, reserveScrollbarGap]);
};

export default useBodyScrollLock;
