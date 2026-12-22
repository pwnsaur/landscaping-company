'use client';

import { useEffect, useRef } from 'react';
import styled from 'styled-components';

import type { SceneName } from './scenes';

type MeadowProps = {
  scene: SceneName;
  className?: string;
};

/**
 * Drawn meadow that grows in and sways in the wind. Decorative, so hidden from assistive
 * technology. The drawing code loads when the canvas first comes on screen and runs only
 * while it is visible. Size it from the outside with `styled(Meadow)`.
 */
const Meadow = ({ scene, className }: MeadowProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') return;

    let isMounted = true;
    let stop: (() => void) | undefined;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      void import('./engine').then(({ growMeadow }) => {
        if (isMounted) stop = growMeadow(canvas, scene);
      });
    });
    observer.observe(canvas);

    return () => {
      isMounted = false;
      observer.disconnect();
      stop?.();
    };
  }, [scene]);

  return <Canvas ref={canvasRef} className={className} aria-hidden='true' />;
};

export default Meadow;

const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
`;
