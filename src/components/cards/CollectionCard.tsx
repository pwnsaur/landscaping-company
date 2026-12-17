'use client';

import Image from 'next/image';
import Link from 'next/link';
import styled from 'styled-components';

import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';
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
          <Media>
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
          <Meta>{meta}</Meta>
          <Title>{title}</Title>
          <Excerpt>{excerpt}</Excerpt>
          <Action>{actionLabel}</Action>
        </Description>
      </StyledLink>
    </Card>
  );
};

export default CollectionCard;

const Card = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
`;

const StyledLink = styled(Link)`
  display: flex;
  flex-direction: column;
  flex: 1;
  width: 100%;
  height: 100%;
  color: inherit;
  border-radius: ${theme.radii.lg};

  &:focus-visible {
    outline: 2px solid ${theme.colors.darkGreen};
    outline-offset: 4px;
  }
`;

const Media = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: ${theme.radii.lg};
  overflow: hidden;
  background: ${theme.palette.linen300};
`;

const MediaPlaceholder = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${theme.radii.lg};
  background: ${theme.gradients.placeholder};
`;

const StyledImage = styled(Image)`
  object-fit: cover;
  transition: transform 0.7s ${theme.motion.easingEmphasized};

  ${StyledLink}:hover & {
    transform: scale(1.04);
  }
`;

const Description = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1;
  gap: 0.6rem;
  padding: 1.25rem 0.25rem 0;

  ${media.down('md')`
    padding-top: 1rem;
  `}
`;

const Meta = styled.p`
  text-transform: uppercase;
  letter-spacing: ${theme.typography.eyebrowTracking};
  font-size: ${theme.typography.label};
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.accentStrong};
`;

const Title = styled.h2`
  line-height: ${theme.typography.lineHeightHeading};
  font-size: clamp(1.35rem, 1.9vw, 1.7rem);
  font-weight: ${theme.fontWeights.medium};
  color: ${theme.colors.title};
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
`;

const Excerpt = styled.p`
  flex: 1;
  line-height: ${theme.typography.lineHeightBody};
  color: ${theme.semantic.text.muted};
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
`;

const Action = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.4rem;
  font-size: 0.92rem;
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.darkGreen};
  transition: gap ${theme.motion.normal} ${theme.motion.easing};

  &::after {
    content: '→';
  }

  ${StyledLink}:hover & {
    gap: 0.75rem;
  }
`;
