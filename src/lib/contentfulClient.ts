import { createClient } from 'contentful';

import { readEnv } from './env';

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
  });

  return cachedClient;
};
