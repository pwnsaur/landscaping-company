import styled, { css } from 'styled-components';

import { yielding } from '../mixins';
import { color, radius, space } from '../vars';

import { styleProps } from './styleProps';

/**
 * A raised panel. Use sparingly — only around interactive groups (forms, empty
 * states). Text content sits directly on the page.
 */
export const Surface = styled.div`
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.lg};
  background: ${color.bg.surface};
  padding: ${space[10]};
`;

export type MediaFrameProps = {
  /** Aspect ratio like `'16 / 9'`. Leave out when the content sets the height. */
  ratio?: string;
  radius?: 'md' | 'lg';
};

/**
 * Frame for images: rounded, clipped, with a placeholder tone while loading.
 * Put a `next/image` with `fill` inside.
 */
export const MediaFrame = styled.div.withConfig(styleProps('ratio', 'radius'))<MediaFrameProps>`
  position: relative;
  /* Not hidden: that would make the frame a scroller, and photos inside follow the page (throughWindow). */
  overflow: clip;
  width: 100%;
  border-radius: ${({ radius: corner = 'lg' }) => radius[corner]};
  background: ${color.bg.sunken};
  ${yielding}
  ${({ ratio }) =>
    ratio &&
    css`
      aspect-ratio: ${ratio};
    `}

  img {
    object-fit: cover;
  }
`;

/** Full-width hairline separator. Follows the theme. */
export const Divider = styled.hr`
  width: 100%;
  height: 0;
  border: none;
  border-top: 1px solid ${color.border.subtle};
`;
