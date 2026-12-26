import { createClient } from 'contentful';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

import { readEnv } from './env';

/**
 * A build can wait: it has nothing to fall back on. A visitor who opens a page that was never made can't.
 * The library itself would wait 30 seconds, six times over.
 */
const PATIENCE = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD ? {} : { timeout: 8000, retryLimit: 1 };

let cachedClient: ReturnType<typeof createClient> | null = null;

export const getContentfulClient = () => {
  if (cachedClient) return cachedClient;

  const space = readEnv('CONTENTFUL_SPACE_ID');
  const accessToken = readEnv('CONTENTFUL_ACCESS_TOKEN');
  if (!space || !accessToken) {
    throw new Error('Contentful needs CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN');
  }

  cachedClient = createClient({
    space,
    environment: 'master',
    accessToken,
    proxy: false,
    ...PATIENCE,
  });

  return cachedClient;
};
