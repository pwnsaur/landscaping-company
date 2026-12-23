import styled, { css } from 'styled-components';

import { transition } from '../mixins';
import { color } from '../vars';

/**
 * For a row where one word is current (menu, filters): one clay line that travels from word to word.
 * Put `lineRow` on the row, `lineStop` on the current word and this last in the row (`as='li'` in a
 * list). `--line-x` and `--line-y` on the row are the padding of its words. Browsers without anchor
 * positioning draw the word's own line. An element, not a pseudo-element: Safari doesn't animate those here.
 */
export const TravellingLine = styled.span.attrs({ 'aria-hidden': true })<{ $isShown?: boolean }>`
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
    ${transition(['left', 'right', 'bottom', 'opacity'], 'slower', 'emphasized')}
  }
`;

export const lineRow = css`
  position: relative;
  anchor-scope: --line-stop;
`;
