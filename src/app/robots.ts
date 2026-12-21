import type { MetadataRoute } from 'next';

import { absoluteUrl } from '@/lib/site';

const robots = (): MetadataRoute.Robots => ({
  rules: {
    userAgent: '*',
    allow: '/',
    disallow: ['/api/', '/design-system', '/en/design-system', '/ru/design-system'],
  },
  sitemap: absoluteUrl('/sitemap.xml'),
});

export default robots;
