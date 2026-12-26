'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => undefined;

/**
 * A browser never asks again for a script it could not fetch, and without one of them React does not
 * start: nothing on the page would answer. This asks again after 1, 2, 3 … 12 seconds, then lets it be.
 * - Only for the scripts the page came with (`async` is written on them); those fetched later have
 *   their own way (Turbopack, `useDrawing`).
 * - Turbopack knows its files by the address as it was written, so that stays the same.
 * - `crossOrigin` makes it another request to Safari, which otherwise repeats the error of a script
 *   that was also preloaded, without asking.
 * - Nobody else hears of the error: Turbopack would soon give up, and React would show the error page.
 */
const AGAIN =
  `addEventListener('error',function(e){var s=e.target,n=s.tries|0;` +
  `if(s.tagName!='SCRIPT'||s.getAttribute('async')==null||s.getAttribute('src').indexOf('/_next/')||n>11)return;` +
  `e.stopPropagation();setTimeout(function(){var c=document.createElement('script');c.tries=n+1;` +
  `c.crossOrigin='';c.setAttribute('async','');c.setAttribute('src',s.getAttribute('src'));document.head.append(c)},1e3*(n+1))},true)`;

/** In the head, so it listens before a script can have failed. Only in the server's HTML: a script put in by React never runs. */
const ScriptsAgain = () => {
  const isInHtml = useSyncExternalStore(never, () => false, () => true);
  return isInHtml ? <script dangerouslySetInnerHTML={{ __html: AGAIN }} /> : null;
};

export default ScriptsAgain;
