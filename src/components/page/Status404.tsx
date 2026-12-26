'use client';

import { notFound } from 'next/navigation';
import { Suspense, use } from 'react';
import { browser } from 'react-dom';

/** Draws nothing. The browser stops here, so the fallback below is only ever drawn on the server. */
const InBrowser = () => {
  use(browser());
  return null;
};

const OnServer = () => notFound();

/**
 * Makes the page it stands on a 404 and leaves everything else on it as it is. When the page itself calls
 * `notFound()`, Next sends an empty one that only a script can fill. Inside a `Suspense` of a page that is
 * built ahead, the call only sets the status and `noindex`. The outer `Suspense` keeps the console quiet:
 * without it React reports in the browser that the server failed (its message 419).
 */
const Status404 = () => (
  <Suspense
    fallback={
      <Suspense>
        <OnServer />
      </Suspense>
    }
  >
    <InBrowser />
  </Suspense>
);

export default Status404;
