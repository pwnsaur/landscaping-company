import { css } from 'styled-components';

import { breakpoints, type Breakpoint } from './tokens';

type CssArgs = Parameters<typeof css>;

/** Raw query strings, for `matchMedia` / `useMediaQuery`. `down` and `up` never overlap. */
const query = {
  down: (bp: Breakpoint) => `(width < ${breakpoints[bp]})`,
  up: (bp: Breakpoint) => `(width >= ${breakpoints[bp]})`,
  canHover: '(hover: hover)',
  /** A finger: whatever a pointer would find out by passing over it has to be there by itself. */
  noHover: '(hover: none)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
  /** To put together with others: `@media ${media.query.wantsMotion} and (scripting: enabled)`. */
  wantsMotion: '(prefers-reduced-motion: no-preference)',
};

/** The visitor asked their device for less motion. For scripts, at the moment something would move. */
export const wantsStill = () => !!window.matchMedia?.(query.reducedMotion).matches;

const block =
  (condition: string) =>
  (...args: CssArgs) => css`
    @media ${condition} {
      ${css(...args)}
    }
  `;

/**
 * Media query helpers. Prefer fluid tokens (`layout.*`, typography roles) and
 * intrinsic layouts (`Grid`) first; reach for a breakpoint only when the layout
 * itself changes.
 *
 *   ${media.down('md')`grid-template-columns: 1fr;`}   // < 768px (phones)
 *   ${media.up('lg')`position: sticky;`}               // ≥ 1024px
 *   ${media.canHover`${Card}:hover & { scale: 1.04; }`} // mouse / trackpad only
 */
export const media = {
  down: (bp: Breakpoint) => block(query.down(bp)),
  up: (bp: Breakpoint) => block(query.up(bp)),
  canHover: block(query.canHover),
  noHover: block(query.noHover),
  wantsMotion: block(query.wantsMotion),
  query,
};
