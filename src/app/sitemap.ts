import type { MetadataRoute } from 'next';

import { localizedPath, routing } from '@/i18n/routing';
import { getProjects, getServices } from '@/lib/contentfulData';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 900;

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/projects', priority: 0.9 },
  { path: '/services', priority: 0.9 },
  { path: '/about', priority: 0.6 },
  { path: '/contacts', priority: 0.8 },
];

type Page = {
  path: string;
  priority: number;
  changeFrequency: 'monthly' | 'yearly';
  lastModified?: string;
};

/** One sitemap entry per page and language, each listing its other languages (hreflang). */
const entriesFor = ({ path, ...rest }: Page): MetadataRoute.Sitemap => {
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [locale, absoluteUrl(localizedPath(locale, path))])
  );

  return routing.locales.map((locale) => ({
    url: absoluteUrl(localizedPath(locale, path)),
    alternates: { languages },
    ...rest,
  }));
};

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const [projects, services] = await Promise.all([getProjects(), getServices()]);

  const pages: Page[] = [
    ...STATIC_ROUTES.map(({ path, priority }) => ({
      path,
      priority,
      changeFrequency: 'monthly' as const,
    })),
    ...projects
      .filter((project) => project.fields.slug)
      .map((project) => ({
        path: `/projects/${project.fields.slug}`,
        lastModified: project.sys.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.7,
      })),
    ...services
      .filter((service) => service.fields.slug)
      .map((service) => ({
        path: `/services/${service.fields.slug}`,
        lastModified: service.sys.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.7,
      })),
  ];

  return pages.flatMap(entriesFor);
};

export default sitemap;
