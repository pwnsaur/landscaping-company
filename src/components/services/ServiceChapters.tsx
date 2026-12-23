'use client';

import { useTranslations } from 'next-intl';
import styled, { css, keyframes } from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  drawnLine,
  drawnLineShown,
  layout,
  LEAF_PATH,
  media,
  MediaFrame,
  onward,
  onwardShown,
  space,
  Stack,
  Text,
  TextLink,
  throughWindow,
  transition,
  unveil,
  z,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { warmImage } from '@/utils/imageWarmup';

export type ServiceChapter = {
  slug: string;
  title: string;
  excerpt?: string;
  imageSrc?: string;
  /** A few projects where this service was done. */
  projects: { slug: string; title: string }[];
};

/** Where the stem stands beside the words, in percent of the width. */
const GUTTER = { left: 37.25, right: 62.75 } as const;
/** On small screens it keeps to the edges: beside a photo on the left it is on the left. */
const EDGE = { left: 99.85, right: 0.15 } as const;

const crossing = (from: number, to: number) => `M${from} 0C${from} 62 ${to} 38 ${to} 100`;

/**
 * Services as chapters: a large photo and a few words, swapping sides. A stem grows down
 * the page as you scroll, crossing from side to side, with a leaf at every service. On small
 * screens it runs along the edge and the chapters lean away from it.
 */
const ServiceChapters = ({ services }: { services: ServiceChapter[] }) => {
  const t = useTranslations('services');

  return (
    <List>
      {services.map(({ slug, title, excerpt, imageSrc, projects }, index) => {
        const isPhotoLeft = index % 2 === 0;
        const side = isPhotoLeft ? 'right' : 'left';
        const nextSide = isPhotoLeft ? 'left' : 'right';
        const isLast = index === services.length - 1;

        return (
          <Chapter key={slug} $side={side}>
            <PhotoSide $side={isPhotoLeft ? 'left' : 'right'}>
              <PhotoMorph name={`service-${slug}`}>
                <Frame ratio='5 / 4' $opens={index > 0}>
                  {imageSrc && (
                    <Picture
                      src={imageSrc}
                      alt=''
                      preset='cardLarge'
                      preload={index === 0}
                    />
                  )}
                </Frame>
              </PhotoMorph>
            </PhotoSide>

            <Stem $side={side} $isLast={isLast} aria-hidden='true' />
            {!isLast && (
              <Crossing viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
                <WidePath d={crossing(GUTTER[side], GUTTER[nextSide])} />
                <SmallPath d={crossing(EDGE[side], EDGE[nextSide])} />
              </Crossing>
            )}
            <Bud $side={side} viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
              <path d={LEAF_PATH} />
            </Bud>

            <Copy $side={side} gap={5}>
              <TitleLine variant='title'>
                <Title
                  href={`/services/${slug}`}
                  onPointerEnter={() => {
                    if (imageSrc) void warmImage({ src: imageSrc, preset: 'portrait', decode: true });
                  }}
                >
                  {title}
                </Title>
              </TitleLine>
              {excerpt && <Text variant='lead'>{excerpt}</Text>}
              {projects.length > 0 && (
                <Work gap={2} align='start'>
                  <Text variant='eyebrow' tone='subtle'>
                    {t('completedWork')}
                  </Text>
                  {projects.map((project) => (
                    <TextLink key={project.slug} href={`/projects/${project.slug}`} arrow='none'>
                      {project.title}
                    </TextLink>
                  ))}
                </Work>
              )}
            </Copy>
          </Chapter>
        );
      })}
    </List>
  );
};

export default ServiceChapters;

const growDown = keyframes`
  from { transform: scaleY(0); }
`;

/** With a little room at the sides, or Safari trims the line where it meets the stem at the edge. */
const growAcross = keyframes`
  from { clip-path: inset(0 -2px 100%); }
  to { clip-path: inset(0 -2px); }
`;

const openBud = keyframes`
  from { scale: 0; }
`;

/** The tip of the stem stays at 60% of the screen height, whichever part it is passing through. */
const TIP = '0% 40%';

const onScroll = (animation: ReturnType<typeof keyframes>) => css`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${animation} linear both;
      animation-timeline: view(block ${TIP});
      animation-range: entry-crossing 0% entry-crossing 100%;
    }
  }
`;

const List = styled.ol`
  --row-gap: ${layout.section};
  display: grid;
  gap: var(--row-gap);

  ${media.down('lg')`
    --row-gap: ${space[20]};
  `}
`;

/** From the top of the words to the middle of their first line, where the leaf is on small screens. */
const FIRST_LINE = '1.25rem';

const Chapter = styled.li<{ $side: 'left' | 'right' }>`
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: 2%;
  align-items: center;

  ${({ $side }) => media.down('lg')`
    grid-template-columns: minmax(0, 1fr);
    row-gap: ${space[6]};
    padding-${$side === 'right' ? 'left' : 'right'}: ${space[8]};
  `}
`;

const PhotoSide = styled.div<{ $side: 'left' | 'right' }>`
  grid-row: 1;
  grid-column: ${({ $side }) => ($side === 'left' ? '1 / 8' : '6 / 13')};

  ${media.down('lg')`
    grid-column: 1;
  `}
`;

/** The first one is there when the page opens, in line with the words above it. */
const Frame = styled(MediaFrame)<{ $opens: boolean }>`
  ${({ $opens }) => $opens && unveil}
  ${media.down('lg')`
    aspect-ratio: 3 / 2;
  `}
`;

const Picture = styled(Photo)`
  ${throughWindow}
  ${transition('transform', 'slower', 'emphasized')}

  ${media.canHover`
    ${Chapter}:has(h2 a:hover) & {
      transform: scale(1.04);
    }
  `}
`;

const Copy = styled(Stack)<{ $side: 'left' | 'right' }>`
  grid-row: 1;
  grid-column: ${({ $side }) => ($side === 'left' ? '1 / 5' : '9 / 13')};

  ${media.down('lg')`
    grid-area: 2 / 1;
  `}
`;

/** Beside the photo a long Russian word may be wider than the column. */
const TitleLine = styled(Text)`
  hyphens: auto;
  overflow-wrap: anywhere;
`;

/** The whole chapter opens the service; the project links sit above this layer. */
const Title = styled(Link)`
  color: ${color.text.link};
  ${drawnLine}

  &::before {
    content: '';
    position: absolute;
    inset: 0;
  }

  &::after {
    ${onward}
    margin-left: ${space[3]};
    vertical-align: -0.12em;
  }

  &:active::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover {
      ${drawnLineShown}
    }

    &:hover::after {
      ${onwardShown}
    }
  `}
`;

const Work = styled(Stack)`
  position: relative;
  z-index: ${z.raised};
  align-self: flex-start;
  margin-top: ${space[2]};
`;

const stemPart = css`
  position: absolute;
  pointer-events: none;
`;

/** The last one ends in its leaf. */
const Stem = styled.span<{ $side: 'left' | 'right'; $isLast: boolean }>`
  ${stemPart}
  top: 0;
  bottom: ${({ $isLast }) => ($isLast ? '50%' : '0')};
  left: ${({ $side }) => GUTTER[$side]}%;
  width: 1px;
  background: ${color.border.strong};
  transform-origin: top;
  ${onScroll(growDown)}

  ${({ $side, $isLast }) => media.down('lg')`
    left: ${$side === 'right' ? '0' : 'calc(100% - 1px)'};
    /* The last one is measured from the end of the photo. */
    grid-row: ${$isLast ? 'auto / 2' : 'auto'};
    bottom: ${$isLast ? `calc(-1 * (${space[6]} + ${FIRST_LINE}))` : '0'};
  `}
`;

const Crossing = styled.svg`
  ${stemPart}
  top: 100%;
  left: 0;
  width: 100%;
  height: var(--row-gap);
  max-width: none;
  overflow: visible;
  fill: none;
  stroke: ${color.border.strong};
  ${onScroll(growAcross)}

  path {
    vector-effect: non-scaling-stroke;
  }
`;

const WidePath = styled.path`
  ${media.down('lg')`
    display: none;
  `}
`;

const SmallPath = styled.path`
  ${media.up('lg')`
    display: none;
  `}
`;

/** Leans towards the words. The path's stem end is its lower right corner. */
const Bud = styled.svg<{ $side: 'left' | 'right' }>`
  ${stemPart}
  top: calc(50% - 1.3rem);
  left: ${({ $side }) => GUTTER[$side]}%;
  width: 1.5rem;
  height: 1.5rem;
  fill: ${color.accent.default};
  transform: ${({ $side }) => ($side === 'left' ? 'translateX(-86%)' : 'translateX(-14%) scaleX(-1)')};
  transform-origin: center;

  ${({ $side }) => media.down('lg')`
    /* An absolute child with a row is placed within that row: beside the title. */
    grid-row: 2;
    top: calc(${FIRST_LINE} - 1.3rem);
    left: ${$side === 'right' ? '0' : '100%'};
  `}

  path {
    transform-origin: 20.5px 20.5px;
  }

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      view-timeline: --bud block;
      /* Just after the stem has reached it. */
      view-timeline-inset: 0% 41%;

      path {
        animation: ${openBud} linear both;
        animation-timeline: --bud;
        animation-range: entry-crossing 0% entry-crossing 300%;
      }
    }
  }
`;
