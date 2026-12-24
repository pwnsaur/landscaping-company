'use client';

import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { isReturningVisit } from '@/utils/pageReturn';

/** How far up the screen a point of a list has come when its leaf unfolds: above the thumb, below the middle. */
const LINE = 0.14;
/** Leaves that begin together open one after another, as on a twig. */
const APART_MS = 110;

/**
 * Around lists whose points have a leaf (`leaf` with `unfoldOnce`). Each unfolds once, when its
 * point has come up the screen, and stays open until the page is left, also on the way back up. What
 * is on the screen when the page opens doesn't wait for a scroll. On a page put back by the Back
 * button, with reduced motion and without scripts all leaves are simply there.
 */
const Unfolding = (props: ComponentPropsWithoutRef<'div'>) => {
  const [isOpen] = useState(isReturningVisit);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen || !ref.current) return;

    let isFirst = true;
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.filter(
          ({ isIntersecting, boundingClientRect }) =>
            isIntersecting || (isFirst && boundingClientRect.bottom <= window.innerHeight)
        );
        isFirst = false;
        reached.forEach(({ target }, turn) => {
          const point = target as HTMLElement;
          point.style.setProperty('--unfold-after', `${turn * APART_MS}ms`);
          point.dataset.unfolded = '';
          observer.unobserve(point);
        });
      },
      // Without an upper limit: whatever a jump down the page leaves behind has been reached too.
      { rootMargin: `1000000px 0px -${LINE * 100}% 0px` }
    );
    for (const point of ref.current.querySelectorAll('li')) observer.observe(point);

    return () => observer.disconnect();
  }, [isOpen]);

  return <Lists {...props} ref={ref} $isOpen={isOpen} />;
};

export default Unfolding;

const Lists = styled.div<{ $isOpen: boolean }>`
  ${({ $isOpen }) =>
    !$isOpen &&
    `
    @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
      li {
        --unfolded: 0;
      }

      li[data-unfolded] {
        --unfolded: 1;
      }
    }
  `}
`;
