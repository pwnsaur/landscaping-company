import { useState } from 'react';
import styled, { css, keyframes } from 'styled-components';

import { color, motion, z } from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { isReturningVisit } from '@/utils/pageReturn';

/**
 * Morning sun through a tree: shadows of leaves that move over the top of every inner page
 * (the home page has its own morning). It belongs to the layout, so it carries on undisturbed
 * from page to page. The shadows are small pictures blurred ahead of time (`npm run shade`)
 * and only turned, so they cost next to nothing.
 */
const LeafShade = () => {
  const pathname = usePathname();
  return pathname === '/' ? null : <Shade />;
};

export default LeafShade;

const Shade = () => {
  const [isSettled] = useState(isReturningVisit);

  return (
    <Light $isSettled={isSettled} aria-hidden='true'>
      <Bough />
      <Twigs />
    </Light>
  );
};

const fadeIn = keyframes`
  from { opacity: 0; }
`;

const swayFar = keyframes`
  from { transform: rotate(-1.1deg) translate(0.4%, -0.6%); }
  to { transform: rotate(1.3deg) translate(-0.8%, 0.8%); }
`;

const swayNear = keyframes`
  0% { transform: rotate(-0.9deg); }
  38% { transform: rotate(0.7deg) translate(-0.5%, 0.3%); }
  62% { transform: rotate(0.1deg) translate(-0.1%, 0.1%); }
  100% { transform: rotate(1.5deg) translate(-0.9%, 0.5%); }
`;

const Light = styled.div<{ $isSettled: boolean }>`
  position: absolute;
  z-index: ${z.behind};
  top: 0;
  right: 0;
  left: 0;
  height: 0;
  overflow-x: clip;
  pointer-events: none;

  ${({ $isSettled }) =>
    !$isSettled &&
    css`
      animation: ${fadeIn} 1800ms ${motion.easing.standard} backwards;
    `}

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 100%;
    height: 46rem;
    background: radial-gradient(ellipse 75% 85% at 88% 0%, ${color.light.sun}, transparent);
  }
`;

/** Hangs in from the upper right and turns around the place where it is attached. */
const leaves = css`
  position: absolute;
  top: 0;
  right: -4%;
  margin-top: -4%;
  width: clamp(38rem, 94vw, 96rem);
  aspect-ratio: 4 / 3;
  transform-origin: 100% 0;
  will-change: transform;
`;

const Bough = styled.div`
  ${leaves}
  background: ${color.light.shadeFar};
  mask: url('/shade/far.webp') center / 100% 100% no-repeat;
  animation: ${swayFar} 11s ${motion.easing.sway} infinite alternate;
`;

const Twigs = styled.div`
  ${leaves}
  background: ${color.light.shadeNear};
  mask: url('/shade/near.webp') center / 100% 100% no-repeat;
  animation: ${swayNear} 8.5s ${motion.easing.sway} infinite alternate;
`;
