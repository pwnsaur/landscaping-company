import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};
const isInBrowser = typeof window !== 'undefined';

/**
 * A value from the address (`?name=…`) on a static page. The page's HTML knows no such value, and
 * the first render in the browser must match that HTML. When the visitor comes from another page
 * (or goes back) there is no HTML to match, and the value is there from the first frame.
 */
const useAddressParam = (name: string) => {
  const isHydrating = useSyncExternalStore(subscribeToNothing, () => false, () => true);
  // On the server this hook would turn the static page into an empty one that waits for scripts.
  // eslint-disable-next-line react-hooks/rules-of-hooks -- never changes within one environment
  const params = isInBrowser ? useSearchParams() : null;
  return { isHydrating, value: isHydrating ? null : (params?.get(name) ?? null) };
};

export default useAddressParam;

/**
 * Changes the value in the address without a navigation; `null` takes it out. Next.js doesn't
 * notice, so `useAddressParam` keeps its old value: the component remembers the change itself.
 */
export const setAddressParam = (name: string, value: string | null) => {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  window.history.replaceState(window.history.state, '', url);
};
