'use client';

import Image from 'next/image';
import styled, { css } from 'styled-components';

import PhotoMorph from '@/components/page/PhotoMorph';
import {
  color,
  lineClamp,
  MediaFrame,
  media,
  radius,
  space,
  Text,
  throughWindow,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { warmImage } from '@/utils/imageWarmup';

type CollectionCardImage = {
  src: string;
  alt: string;
};

export type CardSize = 'md' | 'lg' | 'xl';

const PRESETS = {
  md: IMAGE_PRESETS.card,
  lg: IMAGE_PRESETS.cardLarge,
  xl: IMAGE_PRESETS.panorama,
} as const;

type CollectionCardProps = {
  href: string;
  image?: CollectionCardImage;
  /** Name shared with the cover of the page behind the card, so the photo grows into it. */
  morphName: string;
  priority?: boolean;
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
  priority = false,
  size = 'md',
  meta,
  title,
  excerpt,
}: CollectionCardProps) => {
  const preset = PRESETS[size];

  return (
    <Card>
      <StyledLink
        href={href}
        onPointerEnter={() => warmCover(image?.src)}
        onFocus={() => warmCover(image?.src)}
        onTouchStart={() => warmCover(image?.src)}
      >
        {image ? (
          <PhotoMorph name={morphName}>
            <Media $isPanorama={size === 'xl'}>
              <StyledImage
                src={image.src}
                alt={image.alt}
                fill
                quality={preset.quality}
                preload={priority}
                sizes={preset.sizes}
              />
            </Media>
          </PhotoMorph>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
        {excerpt ? (
          <Description>
            <Text variant='eyebrow'>{meta}</Text>
            <Title variant={size === 'xl' ? 'heading' : 'subheading'} as='h2'>
              {title}
            </Title>
            <Excerpt variant='body' tone='muted'>
              {excerpt}
            </Excerpt>
          </Description>
        ) : (
          <Description>
            <Title variant='subheading' as='h2'>
              {title}
            </Title>
            <Text variant='small' tone='subtle'>
              {meta}
            </Text>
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

const StyledImage = styled(Image)`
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

/** The title underlines on hover: the whole card is one link. */
const Title = styled(Text)`
  ${lineClamp(2)}
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-decoration-color: transparent;
  text-underline-offset: 0.22em;
  ${transition('text-decoration-color', 'slow')}

  ${media.canHover`
    ${StyledLink}:hover & {
      text-decoration-color: ${color.accent.default};
    }
  `}
`;

/** Two lines keep a row of cards even; stacked on a phone there is room for all of it. */
const Excerpt = styled(Text)`
  ${media.up('md')`
    ${lineClamp(2)}
  `}
`;
