import type { CSSProperties, ReactNode } from 'react';
import styled from 'styled-components';

import { media, Reveal, space } from '@/design-system';
import { MOSAIC_GAP, MOSAIC_RATIO, mosaicSpans } from '@/lib/mosaic';

type Place = { index: number; total: number };

type MosaicItemProps = Place & { children: ReactNode };

/**
 * One picture in a `Mosaic`. Pictures inside take their shape from `--mosaic-ratio`; `--pair` is
 * its width in the two-column layout.
 */
export const MosaicItem = ({ index, total, children }: MosaicItemProps) => {
  const span = mosaicSpans(total)[index] ?? 4;

  return (
    <Item
      style={
        {
          '--span': span,
          '--ratio': MOSAIC_RATIO[span],
          '--pair': total % 2 === 1 && index === 0 ? 2 : 1,
        } as CSSProperties
      }
    >
      {children}
    </Item>
  );
};

/**
 * Editorial photo grid: rows of two and three pictures with changing widths (`mosaicSpans`).
 * Two columns on tablets; one on phones, or still two with `dense`.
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
  --mosaic-ratio: var(--ratio);
  grid-column: span var(--span);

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
