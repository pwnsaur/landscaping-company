'use client';

import Image from 'next/image';
import styled from 'styled-components';

import {
  color,
  lineClamp,
  MediaFrame,
  media,
  radius,
  space,
  Text,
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
  xl: IMAGE_PRESETS.cover,
} as const;

type CollectionCardProps = {
  href: string;
  image?: CollectionCardImage;
  priority?: boolean;
  /** `md` in a card grid, `lg` half the page wide, `xl` the full width with a panoramic photo. */
  size?: CardSize;
  meta: string;
  title: string;
  excerpt: string;
};

const warmCover = (src?: string) => {
  if (src) {
    void warmImage({ src, preset: 'cover', decode: true });
  }
};

const CollectionCard = ({
  href,
  image,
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
          <Media ratio={size === 'xl' ? '21 / 9' : '4 / 3'}>
            <StyledImage
              src={image.src}
              alt={image.alt}
              fill
              quality={preset.quality}
              preload={priority}
              sizes={preset.sizes}
            />
          </Media>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
        <Description>
          <Text variant='eyebrow'>{meta}</Text>
          <Title variant={size === 'xl' ? 'heading' : 'subheading'} as='h2'>
            {title}
          </Title>
          <Excerpt variant='body' tone='muted'>
            {excerpt}
          </Excerpt>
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
const Media = styled(MediaFrame)`
  ${media.down('md')`
    aspect-ratio: 4 / 3;
  `}
`;

const MediaPlaceholder = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${radius.lg};
  background: ${color.gradient.placeholder};
`;

const StyledImage = styled(Image)`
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

const Excerpt = styled(Text)`
  ${lineClamp(2)}
`;
