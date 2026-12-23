'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import type { Craft } from './crafts';

const engine = lazyEngine(() => import('./engine'));

/** One of our jobs, done before your eyes in a round window. It starts once it is well in view. Decorative. */
const CraftDrawing = ({ craft }: { craft: Craft }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(
    canvasRef,
    engine,
    ({ drawCraft }, canvas, isReturning) => drawCraft(canvas, craft, { isDone: isReturning }),
    { rootMargin: '0px 0px -25% 0px' }
  );

  return <Canvas ref={canvasRef} aria-hidden='true' />;
};

export default CraftDrawing;

const Canvas = styled.canvas`
  width: 100%;
  aspect-ratio: 1 / 1.06;
`;
