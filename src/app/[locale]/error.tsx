'use client';

import { useEffect } from 'react';

import { Page } from '@/design-system';
import { ErrorFallback } from '@/utils/ErrorBoundary';

/**
 * A page that breaks while it is drawn. The header and the footer stay, so there is a way on, and
 * the next page opened from them is drawn as usual. What breaks in the frame itself ends in `AppShell`.
 */
const PageError = ({ error }: { error: unknown }) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Page>
      <ErrorFallback />
    </Page>
  );
};

export default PageError;
