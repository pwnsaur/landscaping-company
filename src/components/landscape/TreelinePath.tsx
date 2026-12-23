'use client';

import { type ComponentProps, useEffect } from 'react';

import { useIsFromServer } from '@/utils/useIsFromServer';
import { whenIdleAfterLoad } from '@/utils/whenIdle';

import { type Treeline, treelinePath } from './treeline';



const outlines = new Map<Treeline, string>();

const outlineOf = (line: Treeline) => {
  const outline = outlines.get(line) ?? treelinePath(line);
  outlines.set(line, outline);
  return outline;
};

type TreelinePathProps = Omit<ComponentProps<'path'>, 'd'> & {
  /** Defined outside the component: each one is drawn once. */
  line: Treeline;
};

/**
 * A forest edge. Drawing one is slow by the standards of a page starting up, and there it is in the
 * HTML already. So the browser draws its own later, in a quiet moment, for the next page.
 */
const TreelinePath = ({ line, ...props }: TreelinePathProps) => {
  const isFromServer = useIsFromServer();

  useEffect(() => {
    if (!isFromServer) return;
    return whenIdleAfterLoad(() => outlineOf(line));
  }, [isFromServer, line]);

  return <path {...props} d={isFromServer ? undefined : outlineOf(line)} suppressHydrationWarning />;
};

export default TreelinePath;
