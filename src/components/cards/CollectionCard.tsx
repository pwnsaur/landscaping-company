'use client';

import Image from 'next/image';
import Link from 'next/link';
import styled from 'styled-components';

import {
  color,
  focusRing,
  MediaFrame,
  motion,
  radius,
  space,
  Text,
  text,
  transition,
} from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { warmImage } from '@/utils/imageWarmup';

type CollectionCardImage = {
  src: string;
  alt: string;
};

type CollectionCardProps = {
  href: string;
  image?: CollectionCardImage;
  priority?: boolean;
  sizes?: string;
  meta: string;
  title: string;
  excerpt: string;
  actionLabel: string;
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
  sizes = IMAGE_PRESETS.card.sizes,
  meta,
  title,
  excerpt,
  actionLabel,
}: CollectionCardProps) => {
  return (
    <Card>
      <StyledLink
        href={href}
        onPointerEnter={() => warmCover(image?.src)}
        onFocus={() => warmCover(image?.src)}
        onTouchStart={() => warmCover(image?.src)}
      >
        {image ? (
          <Media $ratio='4 / 3'>
            <StyledImage
              src={image.src}
              alt={image.alt}
              fill
              quality={IMAGE_PRESETS.card.quality}
              preload={priority}
              sizes={sizes}
            />
          </Media>
        ) : (
          <MediaPlaceholder aria-hidden='true' />
        )}
        <Description>
          <Text variant='eyebrow'>{meta}</Text>
          <Title variant='subheading' as='h2'>
            {title}
          </Title>
          <Excerpt variant='body' tone='muted'>
            {excerpt}
          </Excerpt>
          <Action>{actionLabel}</Action>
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
  ${focusRing}
`;

const Media = styled(MediaFrame)``;

const MediaPlaceholder = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${radius.lg};
  background: ${color.gradient.placeholder};
`;

const StyledImage = styled(Image)`
  ${transition(['transform'], 'slower', 'emphasized')}

  ${StyledLink}:hover & {
    transform: scale(1.04);
  }
`;

const Description = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1;
  gap: ${space[2]};
  padding: ${space[5]} ${space[1]} 0;
`;

const clamp = (lines: number) => `
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: ${lines};
  -webkit-box-orient: vertical;
`;

const Title = styled(Text)`
  ${clamp(2)}
`;

const Excerpt = styled(Text)`
  flex: 1;
  ${clamp(2)}
`;

const Action = styled.span`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
  margin-top: ${space[2]};
  color: ${color.text.link};
  transition: gap ${motion.duration.base} ${motion.easing.standard};

  &::after {
    content: '→';
  }

  ${StyledLink}:hover & {
    gap: ${space[3]};
  }
`;
