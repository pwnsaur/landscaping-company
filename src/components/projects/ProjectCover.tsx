import Image from 'next/image';
import styled, { keyframes } from 'styled-components';

import PhotoMorph from '@/components/page/PhotoMorph';
import { clipToContainer, color, media } from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';

type ProjectCoverProps = {
  src: string;
  alt: string;
  morphName: string;
};

/** The project's main photo. Starts as wide as the text and opens to the full screen width as you scroll. */
const ProjectCover = ({ src, alt, morphName }: ProjectCoverProps) => (
  <PhotoMorph name={morphName} isCover>
    <Frame>
      <Picture
        src={src}
        alt={alt}
        fill
        preload
        quality={IMAGE_PRESETS.cover.quality}
        sizes={IMAGE_PRESETS.cover.sizes}
      />
    </Frame>
  </PhotoMorph>
);

export default ProjectCover;

const open = keyframes`
  to { clip-path: inset(0 0 round 0); }
`;

/** Clipped, not resized, so opening it moves nothing else on the page. */
const Frame = styled.div`
  position: relative;
  width: 100%;
  height: min(56vw, 86svh);
  background: ${color.bg.sunken};
  clip-path: ${clipToContainer};

  ${media.down('md')`
    height: auto;
    aspect-ratio: 4 / 5;
    max-height: 72svh;
  `}

  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${open} linear both;
      animation-timeline: scroll(root);
      animation-range: 0 26rem;
    }
  }
`;

const Picture = styled(Image)`
  object-fit: cover;
`;
