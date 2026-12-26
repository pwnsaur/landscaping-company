'use client';

import { type ReactNode, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const subscribe = () => () => {};

/**
 * Renders children at the end of `<body>`.
 *
 * Use it for everything that lies over the page (floating buttons; `WholeScreen` brings its own).
 * An ancestor with `transform`, `filter` or an animation — e.g. `Reveal` —
 * otherwise becomes the containing block, and the "fixed" overlay gets pinned
 * to that section instead of the viewport.
 */
const Portal = ({ children }: { children: ReactNode }) => {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  return isClient ? createPortal(children, document.body) : null;
};

export default Portal;
