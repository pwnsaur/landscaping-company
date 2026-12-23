'use client';

import React from 'react';

import type { Season } from '@/components/landscape/growBranch';
import Layout from '@/components/Layout';
import ErrorBoundary from '@/utils/ErrorBoundary';

type Props = {
  season: Season;
  children: React.ReactNode;
};

const AppShell = ({ season, children }: Props) => {
  return (
    <ErrorBoundary>
      <Layout season={season}>{children}</Layout>
    </ErrorBoundary>
  );
};

export default AppShell;
