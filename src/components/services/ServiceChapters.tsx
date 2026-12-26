'use client';

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import styled from 'styled-components';

import Photo, { Mist } from '@/components/page/Photo';
import Unfolding from '@/components/page/Unfolding';
import {
  color,
  distance,
  fitWords,
  layout,
  media,
  MediaFrame,
  mistCleared,
  ONWARD_ROOM,
  onwardAfterText,
  onwardRoom,
  onwardShown,
  space,
  Stack,
  Text,
  TextLink,
  throughWindow,
  titleLine,
  titleLineShown,
  transition,
  unveil,
  z,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { widestWord } from '@/lib/wordWidth';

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
 *
 * It uses nothing of the browser and is a client component all the same: drawn on the server, every
 * chapter would bring the style tags of its parts again. That is 50 KB more HTML to read, for 5 KB
 * less script.
 */
const ServiceChapters = ({ services }: { services: ServiceChapter[] }) => {
  const t = useTranslations('services');
  // One size for all of them, the one that suits the longest.
  const widest = { '--widest-word': widestWord(services.map(({ title }) => title)) } as CSSProperties;

  return (
    <Unfolding points='h2'>
      <List style={widest}>
        {services.map(({ slug, title, excerpt, imageSrc, projects }, index) => {
          const isPhotoLeft = index % 2 === 0;
          const side = isPhotoLeft ? 'right' : 'left';

          return (
            <Chapter key={slug} $side={side} data-chapter>
              <PhotoSide $side={isPhotoLeft ? 'left' : 'right'} data-photo>
                  <Frame ratio='5 / 4' $opens={index > 0}>
                    {imageSrc && (
                      <Picture
                        src={imageSrc}
                        alt=''
                        preset='chapter'
                        preload={index === 0}
                        isSoft
                      />
                    )}
                  </Frame>
              </PhotoSide>

              <Copy $side={side} gap='close' data-copy>
                <TitleLine variant='title'>
                  <Title
                    href={`/services/${slug}`}
                  >
                    {title}
                  </Title>
                </TitleLine>
                {excerpt && <Text tone='muted'>{excerpt}</Text>}
                {projects.length > 0 && (
                  <Work gap='same' align='start'>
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
    </Unfolding>
  );
};

export default ServiceChapters;

const List = styled.ol`
  position: relative;
  display: grid;
  gap: ${layout.section};
`;

const Chapter = styled.li<{ $side: 'left' | 'right' }>`
  position: relative;
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: 2%;
  align-items: center;

  ${({ $side }) => media.down('lg')`
    grid-template-columns: minmax(0, 1fr);
    row-gap: ${distance.close};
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

      + ${Mist} {
        ${mistCleared}
      }
    }
  `}

  ${Chapter}:has(h2 a:active) & + ${Mist} {
    ${mistCleared}
  }
`;

const Copy = styled(Stack)<{ $side: 'left' | 'right' }>`
  grid-row: 1;
  grid-column: ${({ $side }) => ($side === 'left' ? '1 / 5' : '9 / 13')};

  ${media.down('lg')`
    grid-area: 2 / 1;
  `}
`;

/** Beside the photo it has four of the twelve columns: three gaps of 2% and the columns between them. */
const TitleLine = styled(Text)`
  ${onwardRoom}
  ${fitWords('title', `32cqi - ${ONWARD_ROOM}`)}

  ${media.down('lg')`
    ${fitWords('title', `100cqi - ${ONWARD_ROOM}`)}
  `}
`;

/** The whole chapter opens the service; the project links sit above this layer. */
const Title = styled(Link)`
  color: ${color.text.link};
  ${titleLine}

  &::before {
    content: '';
    position: absolute;
    inset: 0;
  }

  &::after {
    ${onwardAfterText}
  }

  &:active::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover {
      ${titleLineShown}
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
  /* With the gap of the column: "next", like every way on. */
  margin-top: calc(${distance.next} - ${distance.close});
`;
