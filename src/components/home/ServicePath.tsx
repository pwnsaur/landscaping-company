import type { CSSProperties } from 'react';
import styled, { css, keyframes } from 'styled-components';

import Photo from '@/components/page/Photo';
import {
  color,
  distance,
  drawnLine,
  drawnLineShown,
  fitWords,
  media,
  MediaFrame,
  onward,
  onwardShown,
  space,
  Text,
  text,
  throughWindow,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { widestWord } from '@/lib/wordWidth';

export type ServicePathItem = {
  id: string;
  title: string;
  excerpt?: string;
  href: string;
  imageSrc?: string;
};

/** Where a stone lies in its stretch of the path, in percent, and which of the shapes it has. */
type StonePlace = { x: number; y: number; shape: number };

const place = (x: number, y: number, shape: number): StonePlace => ({ x, y, shape });

/** Phones: down beside the photo, beside the words, then across to the other side. */
const BESIDE_PHOTO = [place(44, 9, 0), place(60, 35, 1), place(46, 62, 2), place(56, 88, 3)];
const BESIDE_WORDS = [place(44, 30, 2), place(58, 80, 0)];
const ACROSS = [place(76, 20, 1), place(59, 41, 3), place(41, 60, 0), place(24, 80, 2)];

/** Grass grows beside the stones of this shape. */
const TUFTED = 2;

const STONES_PER_SERVICE = 5;

/** Larger screens: one path between the two sides, leaning towards each service in turn. */
const windingPath = (services: number) => {
  const count = services * STONES_PER_SERVICE;
  return Array.from({ length: count }, (_, index) => {
    const along = (index + 0.5) / count;
    const lean = Math.sin(along * services * Math.PI);
    return place(Math.round(50 + lean * 26 + (index % 2 ? 4 : -4)), Math.round(along * 1000) / 10, index % 4);
  });
};

const Stones = ({ places }: { places: StonePlace[] }) =>
  places.map(({ x, y, shape }) => (
    <Spot key={y} style={{ left: `${x}%`, top: `${y}%` }}>
      <Stone $shape={shape} />
      {shape === TUFTED && (
        <Tuft viewBox='0 0 24 20' focusable='false'>
          <path d='M9 20C8 14 5 9 1 6M12 20C12 12 12 6 14 1M15 20C16 14 19 10 23 9' />
        </Tuft>
      )}
    </Spot>
  ));

/**
 * Services as places along a stepping-stone path. On phones the path runs beside each one and
 * crosses over to the next, and the handle of a service is one of its stones. On larger screens
 * it winds down the middle with services on both sides.
 */
const ServicePath = ({ services }: { services: ServicePathItem[] }) => (
  <Path style={{ '--widest-word': widestWord(services.map(({ title }) => title)) } as CSSProperties}>
    <Winding aria-hidden='true' style={{ gridRowEnd: `span ${services.length + 1}` }}>
      <Stones places={windingPath(services.length)} />
    </Winding>
    {services.map(({ id, title, excerpt, href, imageSrc }, index) => {
      const side = index % 2 === 0 ? 'left' : 'right';

      return (
        <Place key={id} $side={side} $row={index + 1}>
          <Way href={href}>
            <Frame ratio='4 / 3'>
              {imageSrc && <Picture src={imageSrc} alt='' preset='path' />}
            </Frame>
            <Lane aria-hidden='true'>
              <Stones places={BESIDE_PHOTO} />
            </Lane>
            <Name variant='heading' as='h3' tone='link'>
              <Label>{title}</Label>
            </Name>
            <Handle />
            {excerpt && <Excerpt tone='muted'>{excerpt}</Excerpt>}
            <Lane aria-hidden='true'>
              <Stones places={BESIDE_WORDS} />
            </Lane>
          </Way>
          {index < services.length - 1 && (
            <Crossing aria-hidden='true' $from={side}>
              <Stones places={ACROSS} />
            </Crossing>
          )}
        </Place>
      );
    })}
  </Path>
);

export default ServicePath;

type Side = 'left' | 'right';

/** Room between two services on a phone, where the path crosses over. */
const CROSSING = '7rem';

const Path = styled.ul`
  display: grid;
  gap: ${CROSSING};

  ${media.up('lg')`
    grid-template-columns: minmax(0, 1fr) 15% minmax(0, 1fr);
    gap: 0;
  `}
`;

const Winding = styled.li`
  display: none;

  ${media.up('lg')`
    display: block;
    position: relative;
    grid-area: 1 / 2;
  `}
`;

const Place = styled.li<{ $side: Side; $row: number }>`
  position: relative;
  container-type: inline-size;
  --lane: ${({ $side }) => ($side === 'left' ? 2 : 1)};
  --place: ${({ $side }) => ($side === 'left' ? 1 : 2)};
  --columns: ${({ $side }) =>
    $side === 'left' ? 'minmax(0, 1fr) 27%' : '27% minmax(0, 1fr)'};

  ${({ $side, $row }) => media.up('lg')`
    grid-column: ${$side === 'left' ? 1 : 3};
    grid-row: ${$row} / span 2;
    padding-bottom: ${space[16]};
  `}
`;

const settle = keyframes`
  from { opacity: 0; scale: 0.7; }
`;

/** Four shapes, none of them quite round, as if picked by hand. */
const SHAPES = [
  { size: '2.7rem', ratio: '10 / 8', radius: '58% 42% 47% 53% / 55% 48% 52% 45%', turn: '-8deg' },
  { size: '2.3rem', ratio: '10 / 9', radius: '44% 56% 58% 42% / 48% 56% 44% 52%', turn: '12deg' },
  { size: '2.9rem', ratio: '10 / 7', radius: '52% 48% 40% 60% / 60% 46% 54% 40%', turn: '5deg' },
  { size: '2.4rem', ratio: '10 / 8', radius: '46% 54% 55% 45% / 44% 58% 42% 56%', turn: '-15deg' },
] as const;

const Spot = styled.span`
  position: absolute;
  translate: -50% -50%;
`;

const Stone = styled.span<{ $shape: number }>`
  display: block;
  background: ${color.scene.stone};
  box-shadow: inset 0 -2px 0 ${color.scene.stoneShade};

  ${({ $shape }) => {
    const { size, ratio, radius, turn } = SHAPES[$shape]!;
    return css`
      width: ${size};
      aspect-ratio: ${ratio};
      border-radius: ${radius};
      rotate: ${turn};
    `;
  }}

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      ${css`
        animation: ${settle} linear both;
      `}
      animation-timeline: view();
      animation-range: cover 6% cover 24%;
    }
  }
`;

const grow = keyframes`
  from { scale: 1 0; }
`;

const Tuft = styled.svg`
  position: absolute;
  right: -0.7rem;
  bottom: 0.1rem;
  width: 1.3rem;
  height: 1.1rem;
  fill: none;
  stroke: ${color.scene.grassFar};
  stroke-width: 1.6;
  stroke-linecap: round;
  transform-origin: bottom;

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      ${css`
        animation: ${grow} linear both;
      `}
      animation-timeline: view();
      animation-range: cover 18% cover 42%;
    }
  }
`;

const Lane = styled.span`
  position: relative;
  grid-column: var(--lane);

  ${media.up('lg')`
    display: none;
  `}
`;

const Crossing = styled.span<{ $from: Side }>`
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  height: ${CROSSING};
  ${({ $from }) => $from === 'right' && 'transform: scaleX(-1);'}

  ${media.up('lg')`
    display: none;
  `}
`;

const Frame = styled(MediaFrame)`
  grid-column: var(--place);

  ${media.up('lg')`
    grid-column: 1 / -1;
  `}
`;

const Picture = styled(Photo)`
  ${throughWindow}
`;

const Label = styled.span`
  ${drawnLine}
`;

/** Beside the path a long word has little room. */
const Name = styled(Text)`
  grid-column: var(--place);
  align-self: center;
  padding-top: ${distance.close};

  ${media.down('lg')`
    ${text.subheading}
    ${fitWords('subheading', `73cqi - ${space[3]}`)}
  `}

  ${media.up('lg')`
    grid-column: 1;
  `}
`;

const Handle = styled.span`
  grid-column: var(--lane);
  place-self: center;
  padding-top: ${distance.close};
  line-height: 0;

  &::after {
    ${onward}
  }

  ${media.up('lg')`
    grid-column: 2;
  `}
`;

const Excerpt = styled(Text)`
  grid-column: var(--place);
  padding-top: ${distance.same};

  ${media.up('lg')`
    grid-column: 1;
    max-width: 30rem;
  `}
`;

const Way = styled(Link)`
  display: grid;
  grid-auto-flow: dense;
  grid-template-columns: var(--columns);
  column-gap: ${space[3]};

  ${media.up('lg')`
    grid-template-columns: minmax(0, 1fr) auto;
  `}

  &:active ${Handle}::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover ${Label} {
      ${drawnLineShown}
    }

    &:hover ${Handle}::after {
      ${onwardShown}
    }
  `}
`;
