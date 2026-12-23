'use client';

import { useState } from 'react';
import styled, { css } from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  drawnLine,
  drawnLineShown,
  lineClamp,
  MediaFrame,
  media,
  onward,
  onwardShown,
  radius,
  space,
  Stack,
  Text,
  throughWindow,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { warmImage } from '@/utils/imageWarmup';
import { notePressed } from '@/utils/shownPhotos';

type CollectionCardImage = {
  src: string;
  alt: string;
};

export type CardSize = 'md' | 'lg' | 'xl';

const PRESETS = {
  md: 'card',
  lg: 'cardLarge',
  xl: 'panorama',
} as const;

type CollectionCardProps = {
  href: string;
  image?: CollectionCardImage;
  /** Name shared with the cover of the page behind the card, so the photo grows into it. */
  morphName: string;
  /**
   * On a listing every photo keeps its name, so the cover of a project shrinks back into its card.
   * Elsewhere only the pressed card's photo travels: the next page may show the others too, further
   * down, and they would fly across the one that is growing.
   */
  isListing?: boolean;
  /** The page's main photo: loads before anything else. */
  priority?: boolean;
  /** Also in view when the page opens. */
  eager?: boolean;
  /** `md` a third of the page wide, `lg` about half, `xl` the full width with a panoramic photo. */
  size?: CardSize;
  meta: string;
  title: string;
  /** Leave out for a quieter card: title first, `meta` small below it. */
  excerpt?: string;
};

const warmCover = (src?: string) => {
  if (src) {
    void warmImage({ src, preset: 'cover', decode: true });
  }
};

/** Photo, title and a line about it; the whole card is one link. In a `Mosaic` the photo takes the shape of its place. */
const CollectionCard = ({
  href,
  image,
  morphName,
  isListing = false,
  priority = false,
  eager = false,
  size = 'md',
  meta,
  title,
  excerpt,
}: CollectionCardProps) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Card>
      <StyledLink
        href={href}
        onClick={({ currentTarget }) => {
          setIsPressed(true);
          if (image) notePressed(image.src, currentTarget.querySelector('img'));
        }}
        onPointerEnter={() => warmCover(image?.src)}
        onFocus={() => warmCover(image?.src)}
        onTouchStart={() => warmCover(image?.src)}
      >
        {image ? (
          <PhotoMorph
            name={isListing || isPressed ? morphName : undefined}
            kind={isListing ? 'card' : undefined}
          >
            <Media $isPanorama={size === 'xl'}>
              <StyledImage
                src={image.src}
                alt={image.alt}
                preset={PRESETS[size]}
                preload={priority}
                eager={eager}
              />
            </Media>
          </PhotoMorph>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
        {excerpt ? (
          <Description>
            <Text variant='eyebrow'>{meta}</Text>
            <TitleRow>
              <Title variant={size === 'xl' ? 'heading' : 'subheading'} as='h2' tone='link'>
                <Label>{title}</Label>
              </Title>
            </TitleRow>
            <Excerpt variant='body' tone='muted'>
              {excerpt}
            </Excerpt>
          </Description>
        ) : (
          <Description>
            <TitleRow>
              <Stack gap={1}>
                <Title variant='subheading' as='h2' tone='link'>
                  <Label>{title}</Label>
                </Title>
                <Text variant='small' tone='subtle'>
                  {meta}
                </Text>
              </Stack>
            </TitleRow>
          </Description>
        )}
      </StyledLink>
    </Card>
  );
};

export default CollectionCard;

const Card = styled.div`
  display: flex;
  height: 100%;
`;

const StyledLink = styled(Link)`
  display: flex;
  flex-direction: column;
  flex: 1;
  border-radius: ${radius.lg};
`;

/** Panoramas become ordinary photos on phones. */
const Media = styled(MediaFrame)<{ $isPanorama: boolean }>`
  aspect-ratio: var(--mosaic-ratio, 4 / 3);

  ${({ $isPanorama }) =>
    $isPanorama &&
    css`
      ${media.up('md')`
        aspect-ratio: 21 / 9;
      `}
    `}
`;

const MediaPlaceholder = styled.div`
  aspect-ratio: var(--mosaic-ratio, 4 / 3);
  border-radius: ${radius.lg};
  background: ${color.gradient.placeholder};
`;

const StyledImage = styled(Photo)`
  ${throughWindow}
  ${transition('transform', 'slower', 'emphasized')}

  ${media.canHover`
    ${StyledLink}:hover & {
      transform: scale(1.04);
    }
  `}
`;

const Description = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${space[2]};
  padding-top: ${space[5]};
`;

/** The title and the card's handle. */
const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};
  width: 100%;

  &::after {
    ${onward}
  }

  ${StyledLink}:active &::after {
    ${onwardShown}
  }

  ${media.canHover`
    ${StyledLink}:hover &::after {
      ${onwardShown}
    }
  `}
`;

const Title = styled(Text)`
  ${lineClamp(2)}
`;

/** A line draws itself under the title on hover: the whole card is one link. */
const Label = styled.span`
  ${drawnLine}

  ${media.canHover`
    ${StyledLink}:hover & {
      ${drawnLineShown}
    }
  `}
`;

/** Two lines keep a row of cards even; stacked on a phone there is room for all of it. */
const Excerpt = styled(Text)`
  ${media.up('md')`
    ${lineClamp(2)}
  `}
`;
