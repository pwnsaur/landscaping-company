import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';

import {
  color,
  IconButton,
  IconGlyph,
  media,
  Portal,
  radius,
  shadow,
  space,
  text,
  z,
} from '@/design-system';

interface ZoomedImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  close: () => void;
  previous: () => void;
  next: () => void;
  zoomedImageIndex: number;
  imagesLength: number;
}

const ZoomedImage = ({
  src,
  alt,
  width,
  height,
  close,
  previous,
  next,
  zoomedImageIndex,
  imagesLength,
}: ZoomedImageProps) => {
  const leftDisabled = zoomedImageIndex === 0;
  const rightDisabled = zoomedImageIndex === imagesLength - 1;

  // Remember what opened the lightbox (captured during render, before focus
  // moves) and return focus there when it closes.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => () => opener?.focus({ preventScroll: true }), [opener]);

  // Move focus into the dialog as soon as the close button mounts.
  const focusOnMount = useCallback((node: HTMLButtonElement | null) => {
    node?.focus({ preventScroll: true });
  }, []);

  const aspectRatio = width / height;
  const imagePositionLabel = `${zoomedImageIndex + 1} / ${imagesLength}`;

  return (
    <Portal>
      <Overlay onClick={close}>
        <Lightbox
          role='dialog'
          aria-modal='true'
          aria-label='Projekta attēls'
          onClick={(e) => e.stopPropagation()}
        >
          <TopBar>
            <Counter>{imagePositionLabel}</Counter>
            <IconButton
              $variant='glass'
              $size='lg'
              type='button'
              aria-label='Aizvērt attēlu'
              ref={focusOnMount}
              onClick={close}
            >
              <IconGlyph aria-hidden='true'>×</IconGlyph>
            </IconButton>
          </TopBar>
          <Viewport>
            <IconButton
              $variant='glass'
              $size='lg'
              type='button'
              aria-label='Iepriekšējais attēls'
              onClick={previous}
              disabled={leftDisabled}
            >
              <IconGlyph aria-hidden='true'>‹</IconGlyph>
            </IconButton>
            <ImageFrame $aspectRatio={aspectRatio}>
              <StyledImage
                src={src}
                alt={alt}
                width={width}
                height={height}
                quality={70}
                sizes='(max-width: 768px) calc(100vw - 7rem), calc(100vw - 17rem)'
              />
            </ImageFrame>
            <IconButton
              $variant='glass'
              $size='lg'
              type='button'
              aria-label='Nākamais attēls'
              onClick={next}
              disabled={rightDisabled}
            >
              <IconGlyph aria-hidden='true'>›</IconGlyph>
            </IconButton>
          </Viewport>
        </Lightbox>
      </Overlay>
    </Portal>
  );
};

export default ZoomedImage;

const StyledImage = styled(Image)`
  width: 100%;
  height: 100%;
  object-fit: contain;
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${z.overlay};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${space[5]};
  background: ${color.overlay.frost};
  backdrop-filter: blur(14px);
`;

const Lightbox = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${space[4]};
  width: min(92vw, 82rem);
  max-height: min(88vh, 58rem);
  padding: ${space[4]};
  border: 1px solid ${color.border.subtle};
  border-radius: ${radius.lg};
  background: ${color.bg.surface};
  box-shadow: ${shadow.lg};

  ${media.down('md')`
    width: calc(100vw - ${space[5]});
    max-height: calc(100vh - ${space[5]});
    padding: ${space[3]};
  `}
`;

const TopBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[3]};
`;

const Counter = styled.p`
  ${text.eyebrow}
  display: inline-flex;
  align-items: center;
  min-height: 2.5rem;
  padding: 0 ${space[4]};
  border-radius: ${radius.pill};
  background: ${color.action.selected};
  color: ${color.text.strong};
  font-variant-numeric: tabular-nums;
`;

const Viewport = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: ${space[3]};
  min-height: 0;

  ${media.down('md')`
    gap: ${space[2]};
  `}
`;

const ImageFrame = styled.div<{ $aspectRatio: number }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(100%, 72vw);
  max-height: min(74vh, 48rem);
  aspect-ratio: ${({ $aspectRatio }) => $aspectRatio};

  ${media.down('lg')`
    width: min(100%, 68vw);
  `}

  ${media.down('md')`
    width: 100%;
    max-height: calc(100vh - 10rem);
  `}
`;
