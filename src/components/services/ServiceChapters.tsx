'use client';

import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  drawnLine,
  drawnLineShown,
  layout,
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

import Vine from './Vine';

export type ServiceChapter = {
  slug: string;
  title: string;
  excerpt?: string;
  imageSrc?: string;
  /** A few projects where this service was done. */
  projects: { slug: string; title: string }[];
};

/**
 * Services as chapters: a large photo and a few words, swapping sides. A vine grows down
 * the page between them (`Vine`). On small screens it runs along the edge and the chapters lean away
 * from it.
 */
const ServiceChapters = ({ services }: { services: ServiceChapter[] }) => {
  const t = useTranslations('services');

  return (
    <List>
      {services.map(({ slug, title, excerpt, imageSrc, projects }, index) => {
        const isPhotoLeft = index % 2 === 0;
        const side = isPhotoLeft ? 'right' : 'left';

        return (
          <Chapter key={slug} $side={side} data-chapter>
            <PhotoSide $side={isPhotoLeft ? 'left' : 'right'} data-photo>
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

            <Copy $side={side} gap={5} data-copy>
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
      <Vine />
    </List>
  );
};

export default ServiceChapters;

const List = styled.ol`
  position: relative;
  display: grid;
  gap: ${layout.section};

  ${media.down('lg')`
    gap: ${space[20]};
  `}
`;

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
