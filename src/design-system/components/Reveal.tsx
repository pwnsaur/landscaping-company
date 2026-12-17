import styled, { keyframes } from 'styled-components';

const rise = keyframes`
  from {
    opacity: 0;
    transform: translate3d(0, 1.25rem, 0);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

/**
 * Fades content up as it scrolls into view. Uses CSS scroll-driven animations,
 * so it needs no JS and leaves content fully visible in browsers without support
 * or when reduced motion is requested.
 */
const Reveal = styled.div`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${rise} linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 70%;
    }
  }
`;

export default Reveal;
