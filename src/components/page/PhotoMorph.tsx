'use client';

import { type ReactNode, useLayoutEffect, useRef, ViewTransition } from 'react';

import { carryPhoto, movesPages } from '@/utils/pageChange/photoTravel';

type PhotoMorphProps = {
  /** The same on both pages, and used once per page: `project-<slug>`. */
  name: string;
  /** This one doesn't travel now. */
  isResting?: boolean;
  /** One frame with the photo in it. */
  children: ReactNode;
};

/**
 * Carries a photo across a page change: it stays on the screen while one page dissolves around it
 * and the next one opens. Browsers without view transitions just change page. The way from one place
 * to the other: `photoTravel`; its timing: `portal.ts` in the design system.
 */
const PhotoMorph = ({ name, isResting = false, children }: PhotoMorphProps) => {
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!boxRef.current) return;
    return carryPhoto(name, boxRef.current, isResting);
  }, [name, isResting]);

  return (
    <ViewTransition name={isResting || movesPages() ? undefined : name} share='photo' default='none'>
      {/*
        A plain element of its own: in server components styled-components puts a <style> tag
        beside the photo, and React would give the shared name to that tag instead.
      */}
      <div ref={boxRef}>{children}</div>
    </ViewTransition>
  );
};

export default PhotoMorph;
