'use client';

import React from 'react';

import Layout from '@/components/Layout';
import ErrorBoundary from '@/utils/ErrorBoundary';

type Props = {
  children: React.ReactNode;
};

const AppShell = ({ children }: Props) => {
  return (
    <ErrorBoundary>
      <Layout>{children}</Layout>
    </ErrorBoundary>
  );
};

export default AppShell;
