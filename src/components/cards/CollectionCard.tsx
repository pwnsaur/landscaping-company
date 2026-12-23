'use client';

import { type ReactNode, useState } from 'react';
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

export type CardSize = 'md' | 'lg' | 'xl' | 'vista';

const PRESETS = {
  md: 'card',
  lg: 'cardLarge',
  xl: 'panorama',
  vista: 'vista',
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
  /** `md` a third of the page wide, `lg` about half, `xl` the full width with a panoramic photo, `vista` from edge to edge. */
  size?: CardSize;
  /** Stands in front of the photo, at its lower edge. */
  foot?: ReactNode;
  meta: string;
  title: string;
};

const warmCover = (src?: string) => {
  if (src) {
    void warmImage({ src, preset: 'cover', decode: true });
  }
};

/** Photo, title and a small line below it; the whole card is one link. In a `Mosaic` the photo takes the shape of its place. */
const CollectionCard = ({
  href,
  image,
  morphName,
  isListing = false,
  priority = false,
  eager = false,
  size = 'md',
  foot,
  meta,
  title,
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
          <Picture>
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
            {foot}
          </Picture>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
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

const Picture = styled.div`
  position: relative;
`;

/** Panoramas become ordinary photos on phones. */
const Media = styled(MediaFrame)<{ $isPanorama: boolean }>`
  aspect-ratio: var(--mosaic-ratio, 4 / 3);
  border-radius: var(--card-corner, ${radius.lg});
  mask: var(--card-mist, none);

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
  padding: ${space[5]} var(--card-inset, 0) 0;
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
  overflow-wrap: anywhere;

  /* In a row they stay even; alone on a phone there is room for all of it. */
  ${media.up('md')`
    ${lineClamp(2)}
  `}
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
