'use client';

import { useLayoutEffect, useRef } from 'react';
import styled, { keyframes } from 'styled-components';

import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import { clipToContainer, color, media, tokens } from '@/design-system';
import { isArriving } from '@/utils/shownPhotos';

type ProjectCoverProps = {
  src: string;
  alt: string;
  morphName: string;
};

/** The project's main photo. Starts as wide as the text and opens to the full screen width as you scroll. */
const ProjectCover = ({ src, alt, morphName }: ProjectCoverProps) => {
  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!isArriving(src)) return;
    // While it travels the moving frame does the clipping (`clip-cover` in GlobalStyles). Clipped
    // here as well, the photo would arrive with see-through edges. Ends just before it lands.
    frameRef.current?.animate(
      { clipPath: [UNCLIPPED, UNCLIPPED] },
      { duration: Number.parseFloat(tokens.motion.duration.morph) - 20 }
    );
  }, [src]);

  return (
    <PhotoMorph name={morphName} kind='cover'>
      <Frame ref={frameRef}>
        <Photo src={src} alt={alt} preset='cover' preload />
      </Frame>
    </PhotoMorph>
  );
};

export default ProjectCover;

const UNCLIPPED = 'inset(0 0 round 0)';

const open = keyframes`
  to { clip-path: ${UNCLIPPED}; }
`;

/** Clipped, not resized, so opening it moves nothing else on the page. */
const Frame = styled.div`
  position: relative;
  width: 100%;
  height: min(56vw, 86svh);
  background: ${color.bg.sunken};
  clip-path: ${clipToContainer};

  img {
    object-fit: cover;
  }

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
