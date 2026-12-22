'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import type { SceneName } from './scenes';

type MeadowProps = {
  scene: SceneName;
  className?: string;
};

const engine = lazyEngine(() => import('./engine'));

/**
 * Drawn meadow that grows in and sways in the wind. Decorative, so hidden from assistive
 * technology. The drawing code loads when the canvas first comes on screen and runs only
 * while it is visible. Size it from the outside with `styled(Meadow)`.
 */
const Meadow = ({ scene, className }: MeadowProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ growMeadow }, canvas, isReturning) =>
    growMeadow(canvas, scene, { isGrown: isReturning })
  );

  return <Canvas ref={canvasRef} className={className} aria-hidden='true' />;
};

export default Meadow;

const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
`;
