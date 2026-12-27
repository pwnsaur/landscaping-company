'use client';

import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import { media } from '@/design-system';
import { isKeptPage, isRestoringPage, onNewVisit } from '@/utils/pageChange/pageReturn';

/** How far up the screen a point of a list has come when its leaf unfolds: above the thumb, below the middle. */
const LINE = 0.18;
/** How far the visitor scrolls before the first leaf unfolds, in screens: a sure movement, not a twitch. */
const WAKE = 0.05;
/** Leaves that begin together open one after another, as on a twig. */
const APART_MS = 110;

type UnfoldingProps = ComponentPropsWithoutRef<'div'> & {
  /** What has to come up the screen: the points of a list, or the titles in it. */
  points?: 'li' | 'h2' | 'h3';
};

/**
 * Around lists whose points have a leaf (`leaf` with `unfoldOnce`), and around titles that open a
 * page (`titleLine`, on phones). Each unfolds once, when its point has come up the screen, and stays
 * open until the page is left, also on the way back up.
 * It answers the visitor: on a page that has just opened nothing unfolds before they scroll, however
 * high on the screen the list is. Every visit begins with closed leaves, also one by the Back button.
 * On the same page in another language, with reduced motion and without scripts all are simply there.
 */
const Unfolding = ({ points = 'li', ...props }: UnfoldingProps) => {
  const [isOpen, setIsOpen] = useState(isKeptPage);
  const [visit, setVisit] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  // Only a page out of the browser's cache is still here when its next visit begins.
  useEffect(
    () =>
      onNewVisit(() => {
        setIsOpen(false);
        setVisit((current) => current + 1);
      }),
    []
  );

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
      if (openedAt === undefined) return;
      // Put back in its place: that isn't the visitor either.
      if (isRestoringPage()) openedAt = window.scrollY;
      else if (Math.abs(window.scrollY - openedAt) >= window.innerHeight * WAKE) wake();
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
    for (const point of ref.current.querySelectorAll<HTMLElement>(points)) {
      delete point.dataset.unfolded;
      observer.observe(point);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    if (document.readyState === 'complete') settle();
    else window.addEventListener('load', settle, { once: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('load', settle);
    };
  }, [isOpen, points, visit]);

  return <Lists {...props} ref={ref} $points={points} $isOpen={isOpen} />;
};

export default Unfolding;

const Lists = styled.div<{ $points: string; $isOpen: boolean }>`
  ${({ $points, $isOpen }) =>
    !$isOpen &&
    `
    @media (scripting: enabled) and ${media.query.wantsMotion} {
      ${$points} {
        --unfolded: 0;
      }

      ${$points}[data-unfolded] {
        --unfolded: 1;
      }
    }
  `}
`;
