'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import { type Craft, REACH } from './crafts';

const engine = lazyEngine(() => import('./engine'));

/** One of our jobs, done quietly beside the title. It has no frame: the ground fades out into the page. Decorative. */
const CraftDrawing = ({ craft }: { craft: Craft }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ drawCraft }, canvas, isReturning) =>
    drawCraft(canvas, craft, { isDone: isReturning })
  );

  const { up, down } = REACH[craft];

  return <Canvas ref={canvasRef} aria-hidden='true' style={{ aspectRatio: 2 / (up + down) }} />;
};

export default CraftDrawing;

const Canvas = styled.canvas`
  display: block;
  width: 100%;
`;
