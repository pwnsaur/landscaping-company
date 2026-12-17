import { css } from 'styled-components';

import { breakpoints, type Breakpoint } from './tokens';

type CssArgs = Parameters<typeof css>;

/**
 * Media query helpers. Prefer fluid tokens (`layout.*`, typography roles) first;
 * reach for a breakpoint only when the layout itself changes.
 *
 *   ${media.down('md')`grid-template-columns: 1fr;`}   // ≤ 768px
 *   ${media.up('lg')`position: sticky;`}               // ≥ 1024px
 */
const down =
  (bp: Breakpoint) =>
  (...args: CssArgs) => css`
    @media (max-width: ${breakpoints[bp]}) {
      ${css(...args)}
    }
  `;

const up =
  (bp: Breakpoint) =>
  (...args: CssArgs) => css`
    @media (min-width: ${breakpoints[bp]}) {
      ${css(...args)}
    }
  `;

/** Raw query strings, for `matchMedia` / `useMediaQuery`. */
const query = {
  down: (bp: Breakpoint) => `(max-width: ${breakpoints[bp]})`,
  up: (bp: Breakpoint) => `(min-width: ${breakpoints[bp]})`,
  canHover: '(hover: hover)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
};

export const media = { down, up, query };
