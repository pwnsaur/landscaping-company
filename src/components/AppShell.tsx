'use client';

import type { ComponentProps } from 'react';

import Layout from '@/components/Layout';
import ErrorBoundary from '@/utils/ErrorBoundary';

/** The boundary is for the frame itself; a page that breaks is caught inside it (`app/[locale]/error.tsx`). */
const AppShell = (props: ComponentProps<typeof Layout>) => {
  return (
    <ErrorBoundary>
      <Layout {...props} />
    </ErrorBoundary>
  );
};

export default AppShell;
