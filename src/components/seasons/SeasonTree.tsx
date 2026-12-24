'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import { media } from '@/design-system';
import useDrawing, { lazyEngine } from '@/drawing/useDrawing';
import { yearAt } from '@/lib/year';

const engine = lazyEngine(() => import('./engine'));

/** The season whose words are being read: beside the tree in the middle of the screen, under it in what is left. */
const readYear = (canvas: HTMLCanvasElement) => {
  // The canvas reaches further than the tree, so it can fade out.
  const tree = (canvas.parentElement ?? canvas).getBoundingClientRect();
  const passages = [...(canvas.closest('[data-year]')?.querySelectorAll('[data-season]') ?? [])].map((passage) =>
    passage.getBoundingClientRect()
  );
  const isBeside = (passages[0]?.left ?? 0) >= tree.right;
  const line = isBeside ? window.innerHeight / 2 : (tree.bottom + window.innerHeight) / 2;

  return yearAt(line, passages.map(({ top, height }) => top + height / 2));
};

/** One tree that lives through the year with the words around it. It has no frame: land and light fade into the page. Decorative. */
const SeasonTree = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(
    canvasRef,
    engine,
    ({ drawYear }, canvas, isReturning) => drawYear(canvas, () => readYear(canvas), { isGrown: isReturning }),
    // It grows once, and slowly: it begins as soon as a little of its place is in view.
    { rootMargin: '0px 0px -8% 0px' }
  );

  return <Canvas ref={canvasRef} aria-hidden='true' />;
};

export default SeasonTree;

const Canvas = styled.canvas`
  position: relative;
  display: block;
  width: 150%;
  max-width: none;
  margin-left: -25%;
  aspect-ratio: 1.5 / 1.06;

  ${media.down('md')`
    /* All of the column, over the sides of what holds it. */
    width: min(125%, 48svh);
    margin-left: 0;
    aspect-ratio: 1.34 / 1.06;
  `}
`;
