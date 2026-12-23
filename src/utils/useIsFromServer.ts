import { useState, useSyncExternalStore } from 'react';

const never = () => () => undefined;

/**
 * True while React takes over a component the server has already drawn, and for as long as that
 * component stays. A drawing that never changes can then leave out what is slow to work out and
 * already on the page: React keeps the server's attributes (add `suppressHydrationWarning`).
 */
export const useIsFromServer = () => {
  const isHydrating = useSyncExternalStore(
    never,
    () => false,
    () => typeof window !== 'undefined'
  );
  return useState(isHydrating)[0];
};
