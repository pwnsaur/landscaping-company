'use client';

import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { media } from '@/design-system';
import { isReturningVisit } from '@/utils/pageReturn';

/** How far up the screen a point of a list has come when its leaf unfolds: above the thumb, below the middle. */
const LINE = 0.18;
/** How far the visitor scrolls before the first leaf unfolds, in screens: a sure movement, not a twitch. */
const WAKE = 0.05;
/** Leaves that begin together open one after another, as on a twig. */
const APART_MS = 110;

/**
 * Around lists whose points have a leaf (`leaf` with `unfoldOnce`). Each unfolds once, when its
 * point has come up the screen, and stays open until the page is left, also on the way back up.
 * It answers the visitor: on a page that has just opened nothing unfolds before they scroll, however
 * high on the screen the list is. On a page put back by the Back button, with reduced motion and
 * without scripts all leaves are simply there.
 */
const Unfolding = (props: ComponentPropsWithoutRef<'div'>) => {
  const [isOpen] = useState(isReturningVisit);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen || !ref.current) return;

    const reached = new Set<HTMLElement>();
    let openedAt: number | undefined;
    let isAwake = false;

    const unfold = () => {
      [...reached].forEach((point, turn) => {
        point.style.setProperty('--unfold-after', `${turn * APART_MS}ms`);
        point.dataset.unfolded = '';
        observer.unobserve(point);
      });
      reached.clear();
    };

    const wake = () => {
      isAwake = true;
      window.removeEventListener('scroll', onScroll);
      unfold();
    };

    const onScroll = () => {
      if (openedAt !== undefined && Math.abs(window.scrollY - openedAt) >= window.innerHeight * WAKE) wake();
    };

    /** A page loaded anew is first put back in its place by the browser: that isn't the visitor. */
    const settle = () => {
      openedAt = window.scrollY;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room < window.innerHeight * WAKE) wake();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) reached.add(target as HTMLElement);
          else reached.delete(target as HTMLElement);
        }
        if (isAwake) unfold();
      },
      // Without an upper limit: whatever a jump down the page leaves behind has been reached too.
      { rootMargin: `1000000px 0px -${LINE * 100}% 0px` }
    );
    for (const point of ref.current.querySelectorAll('li')) observer.observe(point);

    window.addEventListener('scroll', onScroll, { passive: true });
    if (document.readyState === 'complete') settle();
    else window.addEventListener('load', settle, { once: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('load', settle);
    };
  }, [isOpen]);

  return <Lists {...props} ref={ref} $isOpen={isOpen} />;
};

export default Unfolding;

const Lists = styled.div<{ $isOpen: boolean }>`
  ${({ $isOpen }) =>
    !$isOpen &&
    `
    @media (scripting: enabled) and ${media.query.wantsMotion} {
      li {
        --unfolded: 0;
      }

      li[data-unfolded] {
        --unfolded: 1;
      }
    }
  `}
`;
