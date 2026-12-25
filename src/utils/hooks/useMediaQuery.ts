import { useCallback, useSyncExternalStore } from 'react';

const getServerSnapshot = () => false;

/** False on the server and where nothing can be asked (tests). */
const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener('change', onChange);
      return () => list?.removeEventListener('change', onChange);
    },
    [query]
  );

  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false, getServerSnapshot);
};

export default useMediaQuery;
