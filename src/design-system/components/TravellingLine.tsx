import styled, { css } from 'styled-components';

import { transition } from '../mixins';
import { color, radius } from '../vars';

import { styleProps } from './styleProps';

/**
 * For a row where one word is current (menu, filters): one clay line that travels from word to word.
 * Put `lineRow` on the row, `lineStop` on the current word and this last in the row (`as='li'` in a
 * list). `--line-x` and `--line-y` on the row are the padding of its words. `isFilled` fills the
 * whole word instead of underlining it; it only rests there, and whoever uses it moves it
 * (`components/projects/filterMovement`). Browsers without anchor positioning draw the word's own
 * line. An element, not a pseudo-element: Safari doesn't animate those here.
 */
export const TravellingLine = styled.span
  .withConfig(styleProps('isFilled'))
  .attrs({ 'aria-hidden': true })<{ $isShown?: boolean; isFilled?: boolean }>`
  display: none;

  @supports (anchor-scope: --line-stop) {
    display: block;
    position: absolute;
    position-anchor: --line-stop;
    left: calc(anchor(left) + var(--line-x, 0px));
    right: calc(anchor(right) + var(--line-x, 0px));
    bottom: calc(anchor(bottom) + var(--line-y, 0px));
    height: 1px;
    background: ${color.accent.default};
    opacity: ${({ $isShown = true }) => ($isShown ? 1 : 0)};
    pointer-events: none;
    ${transition(['left', 'right', 'top', 'bottom', 'opacity'], 'slower', 'emphasized')}

    ${({ isFilled }) =>
      isFilled &&
      css`
        /* Chrome would start it anew in every frame while the cards change: the fill crept, then ran. */
        transition: none;
        top: anchor(top);
        height: auto;
        border-radius: ${radius.pill};
        background: ${color.action.handleHover};
      `}
  }
`;

export const lineRow = css`
  position: relative;
  anchor-scope: --line-stop;
`;
