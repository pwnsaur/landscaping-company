import type { CSSProperties, ReactNode } from 'react';
import styled, { css } from 'styled-components';

import { media, Reveal, space } from '@/design-system';
import { MOSAIC_GAP, MOSAIC_RATIO, mosaicSpans } from '@/lib/mosaic';

type Place = { index: number; total: number };

/** CSS variables that place one picture. `pair` is its width in the two-column layout. */
const placeVariables = ({ index, total }: Place, set: 'all' | 'own') => {
  const span = mosaicSpans(total)[index] ?? 4;
  return {
    [`--${set}-span`]: span,
    [`--${set}-ratio`]: MOSAIC_RATIO[span],
    [`--${set}-pair`]: total % 2 === 1 && index === 0 ? 2 : 1,
  };
};

type MosaicItemProps = Place & {
  /** Its place when only its own category is shown (see `ProjectFilter`). */
  own?: Place;
  children: ReactNode;
  'data-category'?: string;
};

/**
 * One picture in a `Mosaic`. Pictures inside take their shape from `--mosaic-ratio`.
 */
export const MosaicItem = ({ index, total, own, children, ...rest }: MosaicItemProps) => (
  <Item
    style={
      {
        ...placeVariables({ index, total }, 'all'),
        ...(own && placeVariables(own, 'own')),
      } as CSSProperties
    }
    {...rest}
  >
    {children}
  </Item>
);

/**
 * Editorial photo grid: rows of two and three pictures with changing widths (`mosaicSpans`).
 * Two columns on tablets; one on phones, or still two with `dense`. A parent with
 * `data-filtered` switches the items to their `own` places.
 */
export const Mosaic = styled.div<{ $dense?: boolean }>`
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: ${MOSAIC_GAP * 100}%;
  row-gap: ${({ $dense }) =>
    $dense ? `clamp(${space[3]}, ${MOSAIC_GAP * 100}vw, ${space[8]})` : space[14]};
  --phone-columns: ${({ $dense }) => ($dense ? 2 : 1)};

  ${media.down('lg')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
  `}

  ${({ $dense }) =>
    !$dense &&
    media.down('sm')`
      grid-template-columns: minmax(0, 1fr);
      row-gap: ${space[10]};
    `}
`;

const Item = styled(Reveal)`
  --span: var(--all-span);
  --pair: var(--all-pair);
  --mosaic-ratio: var(--all-ratio);
  grid-column: span var(--span);

  [data-filtered] & {
    --span: var(--own-span, var(--all-span));
    --pair: var(--own-pair, var(--all-pair));
    --mosaic-ratio: var(--own-ratio, var(--all-ratio));
  }

  ${media.down('lg')`
    && {
      --mosaic-ratio: 3 / 2;
      grid-column: span var(--pair);
    }
  `}

  ${media.down('sm')`
    && {
      grid-column: span min(var(--pair), var(--phone-columns));
    }
  `}
`;
