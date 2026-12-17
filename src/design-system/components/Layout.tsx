import styled, { css } from 'styled-components';

import { media } from '../media';
import type { Breakpoint, SpaceStep } from '../tokens';
import { layout, space } from '../vars';

/** A gap is either a spacing step (`4` = 1rem) or a page-rhythm token. */
export type Gap = SpaceStep | 'section' | 'sectionHead';

const gapValue = (gap: Gap) =>
  gap === 'section' ? layout.section : gap === 'sectionHead' ? layout.sectionHead : space[gap];

/**
 * Top-level `<main id="main">` for a page (target of the skip link). Adds the standard top/bottom page padding.
 * `$flush` removes it (pages that start with a full-bleed hero).
 */
export const Page = styled.main.attrs({ id: 'main', tabIndex: -1 })<{ $flush?: boolean }>`
  outline: none;
  display: flex;
  flex-direction: column;
  gap: ${layout.section};
  width: 100%;
  padding: ${({ $flush }) => ($flush ? '0' : `${layout.pageTop} 0 ${layout.pageBottom}`)};
`;

const containerWidth = {
  narrow: layout.containerNarrow,
  content: layout.containerContent,
  wide: layout.containerWide,
};

/**
 * Centres content at a max width and applies the page gutter on both sides.
 * Sizes: `narrow` (text, CTAs), `content`, `wide` (default; grids, heroes).
 */
export const Container = styled.div<{ $size?: keyof typeof containerWidth }>`
  width: 100%;
  max-width: calc(${({ $size = 'wide' }) => containerWidth[$size]} + 2 * ${layout.gutter});
  margin-inline: auto;
  padding-inline: ${layout.gutter};
`;

type StackProps = {
  $gap?: Gap;
  $align?: 'start' | 'center' | 'end' | 'stretch';
};

/** Vertical flow with a consistent gap. The default building block for content. */
export const Stack = styled.div<StackProps>`
  display: flex;
  flex-direction: column;
  align-items: ${({ $align = 'stretch' }) =>
    $align === 'start' || $align === 'end' ? `flex-${$align}` : $align};
  gap: ${({ $gap = 4 }) => gapValue($gap)};
`;

type InlineProps = {
  $gap?: Gap;
  $align?: 'start' | 'center' | 'end' | 'baseline';
  $justify?: 'start' | 'center' | 'end' | 'between';
  $wrap?: boolean;
};

/** Horizontal row that wraps: button groups, link lists, toolbars. */
export const Inline = styled.div<InlineProps>`
  display: flex;
  flex-wrap: ${({ $wrap = true }) => ($wrap ? 'wrap' : 'nowrap')};
  align-items: ${({ $align = 'center' }) =>
    $align === 'start' || $align === 'end' ? `flex-${$align}` : $align};
  justify-content: ${({ $justify = 'start' }) =>
    $justify === 'between'
      ? 'space-between'
      : $justify === 'start' || $justify === 'end'
        ? `flex-${$justify}`
        : $justify};
  gap: ${({ $gap = 4 }) => gapValue($gap)};
`;

/**
 * Responsive auto-fill grid. Columns are at least `$min` wide (default: card width)
 * and stretch to fill the row, so no breakpoints are needed.
 * `$gap` sets both gaps (default: 2rem columns, 3rem rows); `$rowGap` overrides rows.
 */
export const Grid = styled.div<{ $min?: string; $gap?: Gap; $rowGap?: Gap }>`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, ${({ $min }) => $min ?? layout.cardMin}), 1fr));
  column-gap: ${({ $gap = 8 }) => gapValue($gap)};
  row-gap: ${({ $rowGap, $gap }) => gapValue($rowGap ?? $gap ?? 12)};
`;

type SplitProps = {
  /** Relative column widths, e.g. `[1.2, 0.8]`. Defaults to equal columns. */
  $ratio?: [number, number];
  $gap?: Gap;
  $align?: 'start' | 'center' | 'end' | 'stretch';
  /** Stack into one column at and below this breakpoint. Defaults to `lg`. */
  $stackBelow?: Breakpoint;
};

/** Two-column layout that stacks on smaller screens. */
export const Split = styled.div<SplitProps>`
  display: grid;
  grid-template-columns: ${({ $ratio = [1, 1] }) =>
    `minmax(0, ${$ratio[0]}fr) minmax(0, ${$ratio[1]}fr)`};
  align-items: ${({ $align = 'start' }) => $align};
  gap: ${({ $gap = 16 }) => gapValue($gap)};

  ${({ $stackBelow = 'lg', $gap = 16 }) => css`
    ${media.down($stackBelow)`
      grid-template-columns: minmax(0, 1fr);
      gap: min(${gapValue($gap)}, ${space[8]});
    `}
  `}
`;
