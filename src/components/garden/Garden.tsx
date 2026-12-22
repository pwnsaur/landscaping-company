'use client';

import { type RefObject, useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

const engine = lazyEngine(() => import('./engine'));

type GardenProps = {
  /** The tall element that is scrolled through while the garden stays in place. */
  trackRef: RefObject<HTMLElement | null>;
  /** The text beside the garden, which it keeps clear of. */
  textRef: RefObject<HTMLElement | null>;
  /** Called when the story moves: 1.5 is halfway through the second step. */
  onStory: (story: number) => void;
  className?: string;
};

/**
 * A plot that becomes a plan and then a garden while the visitor scrolls. Decorative: the steps
 * beside it say the same in words. The drawing code loads shortly before it comes on screen and
 * runs only while it is visible.
 */
const Garden = ({ trackRef, textRef, onStory, className }: GardenProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(
    canvasRef,
    engine,
    ({ growGarden }, canvas) => {
      const track = trackRef.current;
      const text = textRef.current;
      return track && text ? growGarden(canvas, { track, text, onStory }) : undefined;
    },
    { rootMargin: '100% 0px' }
  );

  return <Canvas ref={canvasRef} className={className} aria-hidden='true' />;
};

export default Garden;

const Canvas = styled.canvas`
  display: block;
  pointer-events: none;
`;
