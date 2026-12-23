'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import { type Season, seasonOf } from './growBranch';

const engine = lazyEngine(() => import('./airEngine'));

/**
 * What is in the evening air at this time of year: a few petals, lights over the grass or leaves,
 * and nothing in winter. Drawn behind the words, drifting in the same wind as the meadow. Loads and runs only on
 * screen; with reduced motion the air is clear.
 */
const Air = ({ season }: { season?: Season }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ fillAir }, canvas, isReturning) =>
    fillAir(canvas, season ?? seasonOf(new Date().getMonth()), { isFilled: isReturning })
  );

  return <Canvas ref={canvasRef} aria-hidden='true' />;
};

export default Air;

const Canvas = styled.canvas`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
`;
