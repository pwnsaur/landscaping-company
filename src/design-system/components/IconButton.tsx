import styled, { css } from 'styled-components';

import { media } from '../media';
import { hover, transition } from '../mixins';
import { color, radius, shadow } from '../vars';

import { styleProps } from './styleProps';

export type IconButtonProps = {
  /**
   * `outline`: bordered square for UI chrome. `glass`: round, floating over media.
   * `ghost`: borderless round, for dense rows.
   */
  variant?: 'outline' | 'glass' | 'ghost';
  /** `sm` 2rem to look at and 2.75rem to press · `md` 2.75rem (default) · `lg` 3.25rem (2.75rem on phones). */
  size?: 'sm' | 'md' | 'lg';
};

const dimensions = {
  sm: { box: '2.75rem', glyph: '1rem' },
  md: { box: '2.75rem', glyph: '1.25rem' },
  lg: { box: '3.25rem', glyph: '1.5rem' },
};

const variants = {
  outline: css`
    border: 1px solid ${color.border.default};
    border-radius: ${radius.md};
    background: ${color.bg.surface};

    ${hover`
      border-color: ${color.border.strong};
      background: ${color.action.ghostHover};
    `}
  `,
  glass: css`
    border: 1px solid ${color.border.subtle};
    border-radius: ${radius.pill};
    background: ${color.bg.surface};
    box-shadow: ${shadow.sm};

    ${hover`
      transform: translateY(-1px);
      border-color: ${color.border.default};
      box-shadow: ${shadow.md};
    `}
  `,
  ghost: css`
    border: 1px solid transparent;
    border-radius: ${radius.pill};

    ${hover`
      background-color: ${color.action.ghostHover};
    `}
  `,
};

/** Small beside a line of text, and still as large as a thumb: what can't be seen of it takes no room. */
const reachesFurther = css`
  margin: -0.375rem;
  padding: calc(0.375rem - 1px);
  background-clip: content-box;
`;

/**
 * Square/round button that holds an `<Icon>`. Always give it an `aria-label`.
 *
 *   <IconButton aria-label='Aizvērt' onClick={close}><Icon name='close' /></IconButton>
 */
export const IconButton = styled.button.withConfig(styleProps('variant', 'size'))<IconButtonProps>`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ size = 'md' }) => dimensions[size].box};
  height: ${({ size = 'md' }) => dimensions[size].box};
  padding: 0;
  ${({ size }) => size === 'sm' && reachesFurther}
  font-size: ${({ size = 'md' }) => dimensions[size].glyph};
  color: ${color.text.strong};
  cursor: pointer;
  ${transition(['background-color', 'border-color', 'box-shadow', 'transform', 'scale', 'opacity'])}
  ${({ variant = 'outline' }) => variants[variant]}

  ${({ size }) =>
    size === 'lg' &&
    media.down('md')`
      width: ${dimensions.md.box};
      height: ${dimensions.md.box};
      font-size: ${dimensions.md.glyph};
    `}

  &:active:not(:disabled) {
    /* Gives a little under the finger. */
    scale: 0.94;
  }

  &:disabled {
    opacity: 0.35;
    cursor: default;
    box-shadow: none;
  }
`;
