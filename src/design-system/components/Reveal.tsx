import styled, { keyframes } from 'styled-components';

import { comingUp } from '../mixins';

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
 * Lets content dawn as it comes up the screen. Uses CSS scroll-driven animations, so it needs no
 * JS and leaves content fully visible in browsers without support or when reduced motion is
 * requested. Not for what stands at the lower edge of a page's first screen: it would rest there
 * half faded.
 */
const Reveal = styled.div`
  ${comingUp(rise, 'content')}

  /* Somebody on a keyboard is here already, however low on the screen it stands. */
  &:focus-within {
    animation: none;
  }
`;

export default Reveal;
