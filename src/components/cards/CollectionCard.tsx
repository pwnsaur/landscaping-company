'use client';

import { useState } from 'react';
import styled, { css } from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  distance,
  media,
  MediaFrame,
  onward,
  onwardShown,
  radius,
  space,
  Stack,
  Text,
  throughWindow,
  titleLine,
  titleLineShown,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { warmImage } from '@/utils/imageWarmup';

export type CardSize = 'md' | 'lg' | 'xl';

const PRESETS = {
  md: 'card',
  lg: 'cardLarge',
  xl: 'panorama',
} as const;

type CollectionCardProps = {
  href: string;
  /** Has no text of its own: the title in the same link names it, and would be read twice. */
  imageSrc?: string;
  /** Name shared with the cover of the page behind the card, so the photo grows into it. */
  morphName: string;
  /**
   * On a listing every photo keeps its name, so the cover of a project shrinks back into its card.
   * Elsewhere only the pressed card's photo travels: the next page may show the others too, further
   * down, and they would fly across the one that is growing. There its title also stands under the
   * heading of a section, so it is one level lower.
   */
  isListing?: boolean;
  /** Without the mist: the pages of projects show every photo as it is. */
  isClear?: boolean;
  /** The page's main photo: loads before anything else. */
  priority?: boolean;
  /** Also in view when the page opens. */
  eager?: boolean;
  /** `md` a third of the page wide, `lg` about half, `xl` the full width with a panoramic photo. */
  size?: CardSize;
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
  imageSrc,
  morphName,
  isListing = false,
  isClear = false,
  priority = false,
  eager = false,
  size = 'md',
  meta,
  title,
}: CollectionCardProps) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Card>
      <StyledLink
        href={href}
        onClick={({ metaKey, ctrlKey, shiftKey, altKey }) => {
          // In a tab of its own: this page stays, and a photo that is ready to go would leave with the next press.
          if (!metaKey && !ctrlKey && !shiftKey && !altKey) setIsPressed(true);
        }}
        onPointerEnter={() => warmCover(imageSrc)}
        onFocus={() => warmCover(imageSrc)}
        onTouchStart={() => warmCover(imageSrc)}
      >
        {imageSrc ? (
          <PhotoMorph name={morphName} isResting={!isListing && !isPressed}>
            <Media $isPanorama={size === 'xl'}>
              <StyledImage
                src={imageSrc}
                alt=''
                preset={PRESETS[size]}
                preload={priority}
                eager={eager}
                isSoft={!isClear}
              />
            </Media>
          </PhotoMorph>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
        <Description>
          <TitleRow>
            <Stack gap='same'>
              <Title variant='subheading' as={isListing ? 'h2' : 'h3'} tone='link'>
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
  padding-top: ${distance.close};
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
`;

/** A line draws itself under the title on hover: the whole card is one link. */
const Label = styled.span`
  ${titleLine}

  ${media.canHover`
    ${StyledLink}:hover & {
      ${titleLineShown}
    }
  `}
`;
