'use client';

import { useTranslations } from 'next-intl';
import styled, { css, keyframes } from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  icon,
  layout,
  LEAF_PATH,
  media,
  MediaFrame,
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

const GUTTER = { left: 37.25, right: 62.75 } as const;

/**
 * Services as chapters: a large photo and a few words, swapping sides. On wide screens a stem
 * grows down the page as you scroll, crossing from side to side, with a leaf at every service.
 */
const ServiceChapters = ({ services }: { services: ServiceChapter[] }) => {
  const t = useTranslations('services');

  return (
    <List>
      {services.map(({ slug, title, excerpt, imageSrc, projects }, index) => {
        const isPhotoLeft = index % 2 === 0;
        const [from, to] = isPhotoLeft ? [GUTTER.right, GUTTER.left] : [GUTTER.left, GUTTER.right];
        const isLast = index === services.length - 1;

        return (
          <Chapter key={slug}>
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

            <Stem $side={isPhotoLeft ? 'right' : 'left'} $isLast={isLast} aria-hidden='true' />
            {!isLast && (
              <Crossing viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
                <path d={`M${from} 0C${from} 62 ${to} 38 ${to} 100`}/>
              </Crossing>
            )}
            <Bud $side={isPhotoLeft ? 'right' : 'left'} viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
              <path d={LEAF_PATH} />
            </Bud>

            <Copy $side={isPhotoLeft ? 'right' : 'left'} gap={5}>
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
                  <Text variant='small' tone='subtle'>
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

const growAcross = keyframes`
  from { clip-path: inset(0 0 100%); }
  to { clip-path: inset(0); }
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
    --row-gap: ${space[16]};
  `}
`;

const Chapter = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: 2%;
  align-items: center;

  ${media.down('lg')`
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: ${space[6]};
  `}
`;

const PhotoSide = styled.div<{ $side: 'left' | 'right' }>`
  grid-row: 1;
  grid-column: ${({ $side }) => ($side === 'left' ? '1 / 8' : '6 / 13')};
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
`;

/** On small screens a long title leaves room for its arrow, which would widen the page otherwise. */
const TitleLine = styled(Text)`
  ${media.down('lg')`
    padding-right: ${space[8]};
  `}
`;

/** The whole chapter opens the service; the project links sit above this layer. */
const Title = styled(Link)`
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-decoration-color: transparent;
  text-underline-offset: 0.18em;
  ${transition('text-decoration-color', 'slow')}

  &::before {
    content: '';
    position: absolute;
    inset: 0;
  }

  &::after {
    ${icon('arrowRight')}
    --size: 0.6em;
    width: var(--size);
    height: var(--size);
    margin-left: ${space[3]};
    /* Takes up no room, so it never drops to a line of its own after a long word. */
    margin-right: calc(-1 * (var(--size) + ${space[3]}));
    color: ${color.text.link};
    opacity: 0.45;
    ${transition(['opacity', 'translate'], 'slow', 'out')}
  }

  ${media.canHover`
    &:hover {
      text-decoration-color: ${color.accent.default};
    }

    &:hover::after {
      opacity: 1;
      translate: 0.25em 0;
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

  ${media.down('lg')`
    display: none;
  `}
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
`;

const Crossing = styled.svg`
  ${stemPart}
  top: 100%;
  left: 0;
  width: 100%;
  height: var(--row-gap);
  max-width: none;
  fill: none;
  stroke: ${color.border.strong};
  ${onScroll(growAcross)}

  path {
    vector-effect: non-scaling-stroke;
  }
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
