import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { type TouchEvent, useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import {
  color,
  Icon,
  IconButton,
  media,
  Portal,
  radius,
  shadow,
  space,
  text,
  z,
} from '@/design-system';
import useFocusTrap from '@/utils/hooks/useFocusTrap';

const SWIPE_THRESHOLD_PX = 50;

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
  const t = useTranslations('projects');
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

  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);

  // Touch: swipe left/right to change image, swipe down to close.
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;

    if (!start || !touch || event.touches.length > 0) {
      return;
    }

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0 && !rightDisabled) next();
      if (dx > 0 && !leftDisabled) previous();
    } else if (dy > SWIPE_THRESHOLD_PX * 1.5 && dy > Math.abs(dx)) {
      close();
    }
  };

  const aspectRatio = width / height;
  const imagePositionLabel = `${zoomedImageIndex + 1} / ${imagesLength}`;

  return (
    <Portal>
      <Overlay onClick={close}>
        <Lightbox
          ref={dialogRef}
          role='dialog'
          aria-modal='true'
          aria-label={t('lightbox')}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <TopBar>
            <Counter>{imagePositionLabel}</Counter>
            <IconButton
              variant='glass'
              size='lg'
              type='button'
              aria-label={t('closePhoto')}
              ref={focusOnMount}
              onClick={close}
            >
              <Icon name='close' />
            </IconButton>
          </TopBar>
          <Viewport>
            <PrevButton
              variant='glass'
              size='lg'
              type='button'
              aria-label={t('previousPhoto')}
              onClick={previous}
              disabled={leftDisabled}
            >
              <Icon name='chevronLeft' />
            </PrevButton>
            <ImageFrame $aspectRatio={aspectRatio}>
              <StyledImage
                src={src}
                alt={alt}
                width={width}
                height={height}
                quality={70}
                sizes='(max-width: 768px) 100vw, calc(100vw - 17rem)'
              />
            </ImageFrame>
            <NextButton
              variant='glass'
              size='lg'
              type='button'
              aria-label={t('nextPhoto')}
              onClick={next}
              disabled={rightDisabled}
            >
              <Icon name='chevronRight' />
            </NextButton>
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

  ${media.down('md')`
    padding: 0;
  `}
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

  /* Phones: full-screen sheet, image edge to edge, arrows underneath. */
  ${media.down('md')`
    width: 100vw;
    height: 100svh;
    max-height: none;
    justify-content: center;
    padding: ${space[4]} ${space[3]};
    border: none;
    border-radius: 0;
    box-shadow: none;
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
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas: 'prev frame next';
  align-items: center;
  justify-items: center;
  gap: ${space[3]};
  flex: 1;
  min-height: 0;

  ${media.down('md')`
    flex: 0 1 auto;
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      'frame frame'
      'prev next';
    row-gap: ${space[5]};
  `}
`;

const PrevButton = styled(IconButton)`
  grid-area: prev;

  ${media.down('md')`
    justify-self: end;
  `}
`;

const NextButton = styled(IconButton)`
  grid-area: next;

  ${media.down('md')`
    justify-self: start;
  `}
`;

const ImageFrame = styled.div<{ $aspectRatio: number }>`
  grid-area: frame;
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
    max-height: calc(100svh - 12rem);
  `}
`;
