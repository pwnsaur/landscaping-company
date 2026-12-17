import styled from 'styled-components';

import { media } from '../media';
import type { Breakpoint, SpaceStep } from '../tokens';
import { layout, space } from '../vars';

import { styleProps } from './styleProps';

/** A gap is either a spacing step (`4` = 1rem) or a page-rhythm token. */
export type Gap = SpaceStep | 'section' | 'sectionHead';

const gapValue = (gap: Gap) =>
  gap === 'section' ? layout.section : gap === 'sectionHead' ? layout.sectionHead : space[gap];

const flexAlign = (value: string) =>
  value === 'start' || value === 'end' ? `flex-${value}` : value;

/**
 * Top-level `<main id="main">` for a page (target of the skip link). Adds the
 * standard top/bottom page padding and spaces its sections by `layout.section`.
 * `flush` removes the padding (pages that start with a full-bleed hero).
 */
export const Page = styled.main
  .withConfig(styleProps('flush'))
  .attrs({ id: 'main', tabIndex: -1 })<{ flush?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${layout.section};
  width: 100%;
  padding: ${({ flush }) => (flush ? '0' : `${layout.pageTop} 0 ${layout.pageBottom}`)};

  /* Focused only by the skip link; no outline needed. */
  &:focus {
    outline: none;
  }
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
export const Container = styled.div.withConfig(styleProps('size'))<{
  size?: keyof typeof containerWidth;
}>`
  width: 100%;
  max-width: calc(${({ size = 'wide' }) => containerWidth[size]} + 2 * ${layout.gutter});
  margin-inline: auto;
  padding-inline: ${layout.gutter};
`;

export type StackProps = {
  gap?: Gap;
  align?: 'start' | 'center' | 'end' | 'stretch';
};

/** Vertical flow with a consistent gap. The default building block for content. */
export const Stack = styled.div.withConfig(styleProps('gap', 'align'))<StackProps>`
  display: flex;
  flex-direction: column;
  align-items: ${({ align = 'stretch' }) => flexAlign(align)};
  gap: ${({ gap = 4 }) => gapValue(gap)};
`;

export type InlineProps = {
  gap?: Gap;
  align?: 'start' | 'center' | 'end' | 'baseline';
  justify?: 'start' | 'center' | 'end' | 'between';
  /** Wrap onto new lines when out of room. Defaults to `true`. */
  wrap?: boolean;
};

/** Horizontal row that wraps: button groups, link lists, toolbars. */
export const Inline = styled.div.withConfig(
  styleProps('gap', 'align', 'justify', 'wrap')
)<InlineProps>`
  display: flex;
  flex-wrap: ${({ wrap = true }) => (wrap ? 'wrap' : 'nowrap')};
  align-items: ${({ align = 'center' }) => flexAlign(align)};
  justify-content: ${({ justify = 'start' }) =>
    justify === 'between' ? 'space-between' : flexAlign(justify)};
  gap: ${({ gap = 4 }) => gapValue(gap)};
`;

export type GridProps = {
  /** Minimum column width. Defaults to `layout.cardMin`. */
  min?: string;
  /** Column gap (and row gap unless `rowGap` is set). Defaults: 2rem columns, 3rem rows. */
  gap?: Gap;
  rowGap?: Gap;
};

/**
 * Responsive auto-fill grid. Columns are at least `min` wide and stretch to
 * fill the row, so no breakpoints are needed.
 */
export const Grid = styled.div.withConfig(styleProps('min', 'gap', 'rowGap'))<GridProps>`
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(min(100%, ${({ min }) => min ?? layout.cardMin}), 1fr)
  );
  column-gap: ${({ gap = 8 }) => gapValue(gap)};
  row-gap: ${({ rowGap, gap }) => gapValue(rowGap ?? gap ?? 12)};
`;

export type SplitProps = {
  /** Relative column widths, e.g. `[1.2, 0.8]`. Defaults to equal columns. */
  ratio?: [number, number];
  gap?: Gap;
  align?: 'start' | 'center' | 'end' | 'stretch';
  /** Stack into one column below this breakpoint. Defaults to `lg`. */
  stackBelow?: Breakpoint;
};

/** Two-column layout that stacks on smaller screens. */
export const Split = styled.div.withConfig(
  styleProps('ratio', 'gap', 'align', 'stackBelow')
)<SplitProps>`
  display: grid;
  grid-template-columns: ${({ ratio = [1, 1] }) =>
    `minmax(0, ${ratio[0]}fr) minmax(0, ${ratio[1]}fr)`};
  align-items: ${({ align = 'start' }) => align};
  gap: ${({ gap = 16 }) => gapValue(gap)};

  ${({ stackBelow = 'lg', gap = 16 }) => media.down(stackBelow)`
    grid-template-columns: minmax(0, 1fr);
    gap: min(${gapValue(gap)}, ${space[8]});
  `}
`;
