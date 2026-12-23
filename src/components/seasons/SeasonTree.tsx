'use client';

import { useRef } from 'react';
import styled from 'styled-components';

import { yearAt } from '@/lib/year';
import useDrawing, { lazyEngine } from '@/utils/hooks/useDrawing';

const engine = lazyEngine(() => import('./engine'));

/** The season whose words are being read: beside the tree in the middle of the screen, under it in what is left. */
const readYear = (canvas: HTMLCanvasElement) => {
  const tree = canvas.getBoundingClientRect();
  const passages = [...(canvas.closest('[data-year]')?.querySelectorAll('[data-season]') ?? [])].map((passage) =>
    passage.getBoundingClientRect()
  );
  const isBeside = (passages[0]?.left ?? 0) >= tree.right;
  const line = isBeside ? window.innerHeight / 2 : (tree.bottom + window.innerHeight) / 2;

  return yearAt(line, passages.map(({ top, height }) => top + height / 2));
};

/** One tree in a round window that lives through the year with the words around it. Decorative. */
const SeasonTree = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useDrawing(canvasRef, engine, ({ drawYear }, canvas, isReturning) =>
    drawYear(canvas, () => readYear(canvas), { isGrown: isReturning })
  );

  return <Canvas ref={canvasRef} aria-hidden='true' />;
};

export default SeasonTree;

const Canvas = styled.canvas`
  width: 100%;
  aspect-ratio: 1 / 1.06;
`;
