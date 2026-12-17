'use client';

import Image from 'next/image';
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import styled from 'styled-components';

import {
  color,
  Icon,
  MediaFrame,
  media,
  radius,
  shadow,
  space,
  text,
  vars,
  z,
} from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';

type CompareImage = { src: string; alt: string };

type BeforeAfterProps = {
  before: CompareImage;
  after: CompareImage;
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** Handle diameter; it stays fully inside the frame at 0% and 100%. */
const HANDLE_SIZE = '3rem';

/**
 * Before/after comparison: drag anywhere on the photo (vertical scrolling still works
 * on touch), or focus the handle and use the arrow keys, Home and End.
 */
const BeforeAfter = ({ before, after }: BeforeAfterProps) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);

  const moveTo = (clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(clamp(((clientX - rect.left) / rect.width) * 100));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    moveTo(event.clientX);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) moveTo(event.clientX);
  };

  const stopDragging = () => setDragging(false);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, (current: number) => number> = {
      ArrowLeft: (current) => current - step,
      ArrowDown: (current) => current - step,
      ArrowRight: (current) => current + step,
      ArrowUp: (current) => current + step,
      PageDown: (current) => current - 10,
      PageUp: (current) => current + 10,
      Home: () => 0,
      End: () => 100,
    };
    const move = moves[event.key];

    if (move) {
      event.preventDefault();
      setPosition((current) => clamp(move(current)));
    }
  };

  return (
    <Frame
      ref={frameRef}
      ratio='3 / 2'
      $dragging={dragging}
      style={{ '--position': `${position}%` } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      <Image
        src={after.src}
        alt={after.alt}
        fill
        quality={IMAGE_PRESETS.cover.quality}
        sizes={IMAGE_PRESETS.cover.sizes}
        draggable={false}
      />
      <BeforeLayer>
        <Image
          src={before.src}
          alt={before.alt}
          fill
          quality={IMAGE_PRESETS.cover.quality}
          sizes={IMAGE_PRESETS.cover.sizes}
          draggable={false}
        />
      </BeforeLayer>

      <Tag $side='left' aria-hidden='true'>Pirms</Tag>
      <Tag $side='right' aria-hidden='true'>Pēc</Tag>

      <Divider aria-hidden='true' />
      <Handle
        role='slider'
        tabIndex={0}
        aria-label='Salīdzināt: pirms un pēc'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${Math.round(position)}% “pirms”`}
        onKeyDown={onKeyDown}
      >
        <Icon name='chevronLeft' />
        <Icon name='chevronRight' />
      </Handle>
    </Frame>
  );
};

export default BeforeAfter;

const Frame = styled(MediaFrame)<{ $dragging: boolean }>`
  max-height: 78svh;
  /* Horizontal drags move the slider; vertical ones still scroll the page. */
  touch-action: pan-y;
  user-select: none;
  cursor: ${({ $dragging }) => ($dragging ? 'grabbing' : 'ew-resize')};

  ${media.down('md')`
    aspect-ratio: 4 / 3;
  `}
`;

const BeforeLayer = styled.div`
  position: absolute;
  inset: 0;
  clip-path: inset(0 calc(100% - var(--position)) 0 0);
`;

const Divider = styled.span`
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--position);
  width: 2px;
  translate: -50% 0;
  background: ${color.bg.glass};
  box-shadow: ${shadow.sm};
  pointer-events: none;
`;

const Handle = styled.div`
  position: absolute;
  top: 50%;
  left: clamp(${HANDLE_SIZE} / 2, var(--position), 100% - ${HANDLE_SIZE} / 2);
  z-index: ${z.raised};
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${HANDLE_SIZE};
  height: ${HANDLE_SIZE};
  translate: -50% -50%;
  border-radius: ${radius.pill};
  background: ${color.bg.glass};
  color: ${color.text.strong};
  box-shadow: ${shadow.lift};
  font-size: ${vars.text.lead.size};
  cursor: inherit;
`;

const Tag = styled.span<{ $side: 'left' | 'right' }>`
  ${text.eyebrow}
  position: absolute;
  top: ${space[4]};
  ${({ $side }) => $side}: ${space[4]};
  padding: ${space[1]} ${space[3]};
  border-radius: ${radius.pill};
  background: ${color.bg.glass};
  color: ${color.text.strong};
  pointer-events: none;
`;
