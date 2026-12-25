'use client';

import styled, { css, keyframes } from 'styled-components';

import { usePhotos } from '@/components/gallery/PhotoViewer';
import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import { clipToContainer, color, layout, media, radius, space, transition, yielding } from '@/design-system';

/**
 * The project's main photo, the cover of the `PhotoViewer` around it. Starts as wide as the text and
 * opens to the full screen width as you scroll. A press opens the viewer, as with every photo here.
 */
const ProjectCover = ({ morphName }: { morphName: string }) => {
  const { cover, opens } = usePhotos();
  if (!cover) return null;

  return (
    <PhotoMorph name={morphName}>
      <Frame {...opens(cover)}>
        <CoverPhoto src={cover.src} alt={cover.alt} preset='cover' preload />
      </Frame>
    </PhotoMorph>
  );
};

export default ProjectCover;

const open = keyframes`
  to { clip-path: inset(0 0 round 0); }
`;

const openRing = keyframes`
  to { inset: ${space[2]}; }
`;

const asThePageScrolls = (movement: typeof open) => css`
  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${movement} linear both;
      animation-timeline: scroll(root);
      animation-range: 0 26rem;
    }
  }
`;

const CoverPhoto = styled(Photo)`
  ${transition('transform', 'slower', 'emphasized')}
`;

/** Clipped, not resized, so opening it moves nothing else on the page. */
const Frame = styled.button`
  position: relative;
  display: block;
  width: 100%;
  height: min(56vw, 86svh);
  padding: 0;
  background: ${color.bg.sunken};
  clip-path: ${clipToContainer};
  cursor: zoom-in;
  ${yielding}

  img {
    object-fit: cover;
  }

  ${media.canHover`
    &:hover ${CoverPhoto} {
      transform: scale(1.015);
    }
  `}

  /* The ring that everything in focus gets around it would be cut off here, so it goes inside. */
  &:focus-visible::after {
    content: '';
    position: absolute;
    inset: ${space[2]} calc(max(${layout.gutter}, (100% - ${layout.containerWide}) / 2) + ${space[2]});
    border: 2px solid ${color.focus.ring};
    border-radius: ${radius.md};
    outline: 2px solid ${color.bg.canvas};
    ${asThePageScrolls(openRing)}
  }

  ${media.down('md')`
    height: auto;
    aspect-ratio: 4 / 5;
    max-height: 72svh;
  `}

  ${asThePageScrolls(open)}
`;
