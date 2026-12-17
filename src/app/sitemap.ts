import type { MetadataRoute } from 'next';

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

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const [projects, services] = await Promise.all([getProjects(), getServices()]);

  return [
    ...STATIC_ROUTES.map(({ path, priority }) => ({
      url: absoluteUrl(path),
      changeFrequency: 'monthly' as const,
      priority,
    })),
    ...projects
      .filter((project) => project.fields.slug)
      .map((project) => ({
        url: absoluteUrl(`/projects/${project.fields.slug}`),
        lastModified: project.sys.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.7,
      })),
    ...services
      .filter((service) => service.fields.slug)
      .map((service) => ({
        url: absoluteUrl(`/services/${service.fields.slug}`),
        lastModified: service.sys.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.7,
      })),
  ];
};

export default sitemap;
