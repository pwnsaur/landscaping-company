import styled, { css } from 'styled-components';

import { media } from '../media';
import { focusRing, transition } from '../mixins';
import { color, radius, shadow } from '../vars';

type IconButtonProps = {
  /** `outline`: bordered square for UI chrome. `glass`: round, floating over media. */
  $variant?: 'outline' | 'glass';
  $size?: 'md' | 'lg';
};

/**
 * Square/round button that holds an icon or glyph. Always give it an `aria-label`.
 */
export const IconButton = styled.button<IconButtonProps>`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ $size = 'md' }) => ($size === 'lg' ? '3.25rem' : '2.75rem')};
  height: ${({ $size = 'md' }) => ($size === 'lg' ? '3.25rem' : '2.75rem')};
  padding: 0;
  color: ${color.text.strong};
  cursor: pointer;
  ${transition(['background-color', 'border-color', 'box-shadow', 'transform', 'opacity'])}
  ${focusRing}

  ${({ $variant = 'outline' }) =>
    $variant === 'outline'
      ? css`
          border: 1px solid ${color.border.default};
          border-radius: ${radius.md};
          background: ${color.bg.surface};

          &:hover:not(:disabled) {
            border-color: ${color.border.strong};
            background: ${color.action.ghostHover};
          }
        `
      : css`
          border: 1px solid ${color.border.subtle};
          border-radius: ${radius.pill};
          background: ${color.bg.surface};
          box-shadow: ${shadow.sm};

          &:hover:not(:disabled) {
            transform: translateY(-1px);
            border-color: ${color.border.default};
            box-shadow: ${shadow.md};
          }
        `}

  ${({ $size }) =>
    $size === 'lg' &&
    media.down('md')`
      width: 2.75rem;
      height: 2.75rem;
    `}

  &:disabled {
    opacity: 0.35;
    cursor: default;
    box-shadow: none;
  }
`;

/** Glyph inside an IconButton (‹ › × …), optically centred. */
export const IconGlyph = styled.span`
  font-size: 1.9em;
  line-height: 1;
  transform: translateY(-0.04em);
`;
