import type { CSSProperties } from 'react';
import styled, { css, keyframes } from 'styled-components';

import Photo from '@/components/page/Photo';
import {
  color,
  distance,
  fitWords,
  media,
  MediaFrame,
  onward,
  onwardShown,
  space,
  Text,
  text,
  throughWindow,
  titleLine,
  titleLineShown,
  tokens,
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

/** Where a stone lies in its stretch of the path, in percent, which of the shapes it has, and where grass has grown beside it. */
type StonePlace = { x: number; y: number; shape: number; grass?: 'left' | 'right' };

const place = (x: number, y: number, shape: number, grass?: StonePlace['grass']): StonePlace => ({ x, y, shape, grass });

/** Phones: down beside the photo, beside the words, then across to the other side. */
const BESIDE_PHOTO = [place(43, 8, 0), place(61, 34, 1), place(45, 61, 2, 'right'), place(58, 88, 3)];
const BESIDE_WORDS = [place(43, 28, 4), place(60, 78, 5, 'left')];
const ACROSS = [place(77, 19, 6), place(60, 42, 2), place(41, 58, 3, 'left'), place(24, 81, 4)];

const STONES_PER_SERVICE = 5;

/** Nobody measures the steps when laying such a path: how far each stone is out of line, in percent of a step. */
const UNEVEN = [0, 9, -6, 4, -10, 7, -3];

/** Larger screens: one path between the two sides, leaning towards each service in turn. */
const windingPath = (services: number) => {
  const count = services * STONES_PER_SERVICE;
  return Array.from({ length: count }, (_, index) => {
    const uneven = UNEVEN[index % UNEVEN.length]! / 100;
    const along = (index + 0.5 + uneven) / count;
    const lean = Math.sin(along * services * Math.PI);
    const grass = index % 5 === 2 ? 'right' : index % 9 === 5 ? 'left' : undefined;
    return place(Math.round(50 + lean * 26 + (index % 2 ? 4 : -4) + uneven * 20), Math.round(along * 1000) / 10, index % SHAPES.length, grass);
  });
};

const Stones = ({ places }: { places: StonePlace[] }) =>
  places.map(({ x, y, shape, grass }) => (
    <Spot key={y} style={{ left: `${x}%`, top: `${y}%` }}>
      <Stone $shape={shape} />
      {grass && (
        <Tuft $side={grass} viewBox='0 0 24 20' focusable='false'>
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
              {imageSrc && <Picture src={imageSrc} alt='' preset='path' isSoft />}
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

/** Flat stones picked by hand: no two alike, straight on one side and worn on the other. Drawn 100 wide and 80 high. */
const SHAPES = [
  { size: '3.3rem', turn: '-6deg', outline: 'M83 18Q87 24 88 38L89 43Q90 57 80 63L76 66Q66 72 50 69L44 68Q29 64 21 58L18 55Q10 49 7 41L6 38Q3 29 12 20L16 17Q25 8 47 8L56 9Q77 9 81 16Z' },
  { size: '2.8rem', turn: '6deg', outline: 'M77 15Q93 24 92 34L92 38Q91 49 81 56L77 58Q67 65 53 68L47 69Q32 72 23 56L19 50Q10 34 14 26L15 23Q19 16 35 10L40 8Q56 3 71 12Z' },
  { size: '3.6rem', turn: '-3deg', outline: 'M38 12Q48 9 65 14L71 16Q88 21 90 34L90 39Q92 52 81 60L77 63Q65 71 54 69L50 68Q39 66 24 56L18 52Q3 41 11 31L14 27Q22 17 33 13Z' },
  { size: '2.7rem', turn: '-10deg', outline: 'M85 35Q87 53 75 59L70 62Q58 68 38 64L30 62Q10 58 14 43L15 37Q18 21 32 15L37 13Q51 7 64 9L69 9Q82 11 84 29Z' },
  { size: '3.1rem', turn: '6deg', outline: 'M89 40Q92 56 78 60L73 62Q60 66 38 61L30 59Q9 53 9 40L9 35Q10 21 20 14L24 11Q35 4 56 10L64 12Q85 18 88 34Z' },
  { size: '3rem', turn: '-7deg', outline: 'M37 12Q52 8 69 17L76 20Q93 28 92 36L92 38Q91 46 68 56L60 61Q37 71 24 61L18 57Q5 47 10 34L12 29Q17 16 32 13Z' },
  { size: '2.8rem', turn: '12deg', outline: 'M51 7Q70 6 80 23L84 29Q95 46 86 55L83 59Q75 68 57 68L50 68Q32 69 21 53L17 47Q6 31 14 21L17 17Q25 7 44 7Z' },
];

/** One stone as a picture, with a low edge below it. */
const stonePicture = (outline: string) => {
  const { stone, stoneShade } = tokens.color.scene;
  return `url('data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"><path d="${outline}" transform="translate(0 4)" fill="${stoneShade}"/><path d="${outline}" fill="${stone}"/></svg>`
  )}')`;
};

/** Knows what each stone looks like, so that it is said once and not for every stone. */
const Path = styled.ul`
  ${SHAPES.map(({ outline }, shape) => `--stone-${shape}: ${stonePicture(outline)};`)}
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

const Spot = styled.span`
  position: absolute;
  translate: -50% -50%;
`;

const Stone = styled.span<{ $shape: number }>`
  display: block;
  aspect-ratio: 100 / 80;

  ${({ $shape }) => {
    const { size, turn } = SHAPES[$shape]!;
    return css`
      width: ${size};
      rotate: ${turn};
      background: var(--stone-${$shape}) center / contain no-repeat;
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

const Tuft = styled.svg<{ $side: 'left' | 'right' }>`
  position: absolute;
  ${({ $side }) => $side}: -0.45rem;
  bottom: 0.2rem;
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
  ${titleLine}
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
      ${titleLineShown}
    }

    &:hover ${Handle}::after {
      ${onwardShown}
    }
  `}
`;
