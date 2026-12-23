'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, type Treeline } from '@/components/landscape/treeline';
import TreelinePath from '@/components/landscape/TreelinePath';
import Meadow from '@/components/meadow/Meadow';
import { color, media, z } from '@/design-system';
import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

import { groundPath } from './ground';

const engine = lazyEngine(() => import('./engine'));

const HILLS: { fill: string; line: Treeline }[] = [
  { fill: color.scene.hillFar, line: { seed: 22, land: 250, roll: 30, trees: [8, 24], clearings: 0.5 } },
  { fill: color.scene.hillMid, line: { seed: 6, land: 335, roll: 26, trees: [18, 50], clearings: 0.4 } },
];

const GROUND = groundPath();

/**
 * A garden in the making, on a mild morning: a young tree just planted, the tools resting beside
 * it, and a robin that comes to see what was dug up. The sky begins in the colour of the page and
 * the plants in front root in the dark section below, so the scene has no edges. Decorative.
 */
const Planting = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ drawPlanting }, canvas, isReturning) =>
    drawPlanting(canvas, { isGrown: isReturning })
  );

  return (
    <Scene aria-hidden='true'>
      <Sun />
      <Hills
        viewBox={`0 0 ${LANDSCAPE_WIDTH} ${LANDSCAPE_HEIGHT}`}
        preserveAspectRatio='xMidYMax slice'
        focusable='false'
      >
        <defs>
          {HILLS.map(({ fill }, index) => (
            <linearGradient key={index} id={`planting-hill-${index}`} x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0' stopColor={fill} />
              {/* Haze gathers at the foot of each hill. */}
              <stop offset='1' stopColor={`color-mix(in srgb, ${fill} 20%, ${color.scene.hillFar})`} />
            </linearGradient>
          ))}
        </defs>
        {HILLS.map(({ line }, index) => (
          <TreelinePath key={index} line={line} fill={`url(#planting-hill-${index})`} />
        ))}
      </Hills>
      <Ground viewBox='0 0 100 100' preserveAspectRatio='none' focusable='false'>
        <defs>
          <linearGradient id='planting-ground' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor={color.scene.hillNear} />
            <stop offset='1' stopColor={color.scene.grassMid} />
          </linearGradient>
        </defs>
        <path d={GROUND} fill='url(#planting-ground)' />
      </Ground>
      <Work ref={canvasRef} />
      <Front scene='front' />
    </Scene>
  );
};

export default Planting;

const Scene = styled.div`
  position: relative;
  height: min(56vw, 82svh);
  overflow: clip;
  background: linear-gradient(
    ${color.bg.canvas} 0%,
    ${color.scene.dawn} 46%,
    ${color.scene.hillFar} 78%
  );

  ${media.down('md')`
    height: min(118vw, 74svh);
  `}
`;

const Sun = styled.div`
  position: absolute;
  top: 25%;
  left: 24%;
  width: clamp(4rem, 7vw, 7rem);
  aspect-ratio: 1;

  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
  }

  &::before {
    inset: -190%;
    background: radial-gradient(closest-side, ${color.scene.sun}, transparent);
    opacity: 0.55;
  }

  &::after {
    inset: 0;
    background: ${color.scene.sun};
  }
`;

const Hills = styled.svg`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 86%;
  max-width: none;
`;

const Ground = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
`;

const Work = styled.canvas`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
`;

const Front = styled(Meadow)`
  position: absolute;
  z-index: ${z.raised};
  bottom: -1px;
  left: 0;
  height: clamp(7.5rem, 16vw, 13rem);
`;
