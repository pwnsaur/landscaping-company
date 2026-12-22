'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import type { Season } from './engine';

const engine = lazyEngine(() => import('./engine'));

/** The same tree in one season, in a round window. Decorative; grows when it comes on screen. */
const SeasonTree = ({ season }: { season: Season }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ drawSeason }, canvas, isReturning) =>
    drawSeason(canvas, season, { isGrown: isReturning })
  );

  return <Canvas ref={canvasRef} aria-hidden='true' />;
};

export default SeasonTree;

const Canvas = styled.canvas`
  width: 100%;
  aspect-ratio: 1 / 1.06;
`;
