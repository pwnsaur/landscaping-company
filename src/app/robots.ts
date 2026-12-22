import type { MetadataRoute } from 'next';

import { absoluteUrl, isLaunched } from '@/lib/site';

/** Crawling stays allowed before launch: crawlers must open a page to see its `noindex`. */
const robots = (): MetadataRoute.Robots => ({
  rules: {
    userAgent: '*',
    allow: '/',
    disallow: ['/api/', '/design-system', '/en/design-system', '/ru/design-system'],
  },
  ...(isLaunched() && { sitemap: absoluteUrl('/sitemap.xml') }),
});

export default robots;
