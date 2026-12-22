'use client';

import { type RefObject, useEffect, useRef } from 'react';
import styled from 'styled-components';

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

  useEffect(() => {
    const canvas = canvasRef.current;
    const track = trackRef.current;
    const text = textRef.current;
    if (!canvas || !track || !text || typeof IntersectionObserver === 'undefined') return;

    let isMounted = true;
    let stop: (() => void) | undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void import('./engine').then(({ growGarden }) => {
          if (isMounted) stop = growGarden(canvas, { track, text, onStory });
        });
      },
      { rootMargin: '100% 0px' }
    );
    observer.observe(canvas);

    return () => {
      isMounted = false;
      observer.disconnect();
      stop?.();
    };
  }, [trackRef, textRef, onStory]);

  return <Canvas ref={canvasRef} className={className} aria-hidden='true' />;
};

export default Garden;

const Canvas = styled.canvas`
  display: block;
  pointer-events: none;
`;
