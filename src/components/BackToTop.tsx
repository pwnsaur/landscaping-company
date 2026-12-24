import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import styled, { keyframes } from 'styled-components';

import { color, Icon, IconButton, layout, media, Portal, space, transition, z } from '@/design-system';
import { moveFocus } from '@/utils/moveFocus';
import { isRestoringPage } from '@/utils/pageReturn';
import { scrollToTop } from '@/utils/scrollToTop';

/** Never appears before the visitor is this many screens down. */
const SHOW_AFTER_SCREENS = 1.5;
/** How far, in pixels, somebody has to go the other way before we call it turning back. */
const TURN = 24;

/**
 * Floating button to the top of the page. It comes when it may be wanted, when the visitor turns
 * back or reaches the end, and stays out of the way of the one who is walking on. Its ring fills up
 * as the page is read.
 */
const BackToTop = () => {
  const t = useTranslations('common');
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    let isTurningBack = false;
    // The furthest point in the direction the visitor is going.
    let furthest = window.scrollY;

    const measure = () => {
      const { scrollY, innerHeight } = window;
      if (isRestoringPage()) {
        isTurningBack = false;
        furthest = scrollY;
      } else if (isTurningBack ? scrollY > furthest + TURN : scrollY < furthest - TURN) {
        isTurningBack = !isTurningBack;
        furthest = scrollY;
      } else {
        furthest = isTurningBack ? Math.min(furthest, scrollY) : Math.max(furthest, scrollY);
      }

      const isAtEnd = scrollY + innerHeight > document.documentElement.scrollHeight - TURN;
      setIsShown(scrollY > innerHeight * SHOW_AFTER_SCREENS && (isTurningBack || isAtEnd));
    };
    const update = () => {
      if (isRestoringPage()) flushSync(measure);
      else measure();
    };

    // Not `update`: React can't flush while it is still mounting this.
    measure();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const goToTop = () => {
    // The button is about to disappear: hand the focus to the start of the page.
    moveFocus(document.getElementById('main'));
    scrollToTop();
  };

  return (
    <Portal>
      <Floating
        type='button'
        variant='glass'
        size='lg'
        $isShown={isShown}
        aria-label={t('backToTop')}
        onClick={goToTop}
      >
        <Ring viewBox='0 0 48 48' aria-hidden='true' focusable='false'>
          <circle cx='24' cy='24' r='23' pathLength='1' />
        </Ring>
        <Icon name='arrowUp' />
      </Floating>
    </Portal>
  );
};

export default BackToTop;

const Floating = styled(IconButton)<{ $isShown: boolean }>`
  position: fixed;
  right: ${layout.gutter};
  bottom: ${space[6]};
  z-index: ${z.nav};
  opacity: ${({ $isShown }) => ($isShown ? 1 : 0)};
  translate: 0 ${({ $isShown }) => ($isShown ? '0' : space[3])};
  /* Hidden also means out of the tab order. */
  visibility: ${({ $isShown }) => ($isShown ? 'visible' : 'hidden')};
  ${transition(['opacity', 'translate', 'visibility', 'transform', 'box-shadow'], 'slow', 'out')}

  ${media.down('md')`
    bottom: max(${space[4]}, env(safe-area-inset-bottom, 0px));
  `}
`;

const fill = keyframes`
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
`;

/** Lies on the button's border. Without scroll-driven animations it simply isn't drawn. */
const Ring = styled.svg`
  position: absolute;
  inset: -1px;
  width: calc(100% + 2px);
  max-width: none;
  height: calc(100% + 2px);
  fill: none;
  stroke: ${color.accent.default};
  stroke-width: 1.5;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transform: rotate(-90deg);
  pointer-events: none;

  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      circle {
        animation: ${fill} linear both;
        animation-timeline: scroll(root block);
      }
    }
  }
`;
