import { cache } from 'react';

import type { Locale } from '@/i18n/routing';
import { getContentfulClient } from '@/lib/contentfulClient';
import { toSiteSettings, type SiteSettings } from '@/lib/siteSettings';
import {
  localizeProject,
  localizeService,
  localizeSiteSettings,
  localizeTestimonial,
} from '@/lib/translation/localizeContent';
import {
  TypeProject,
  TypeProjectSkeleton,
  TypeService,
  TypeServiceSkeleton,
  TypeSiteSettings,
  TypeSiteSettingsSkeleton,
  TypeTestimonial,
  TypeTestimonialSkeleton,
} from '@/types/contentfulTypes';

/**
 * Contentful queries. Content is written in Latvian; pass a locale to get an English or
 * Russian copy (machine-translated and cached, see src/lib/translation). Every function is
 * wrapped in React `cache`, so a page and the layout share one request per render.
 */

const fetchServices = cache(async (): Promise<TypeService[]> => {
  try {
    const client = getContentfulClient();
    // `order` is set by the editor; services without it go last, alphabetically.
    const { items } = await client.getEntries<TypeServiceSkeleton>({
      content_type: 'service',
      order: ['fields.order', 'fields.title'],
    });
    return items as TypeService[];
  } catch (error) {
    console.error('[contentful] Failed to fetch services', error);
    return [];
  }
});

const fetchProjects = cache(async (): Promise<TypeProject[]> => {
  try {
    const client = getContentfulClient();
    // Newest first; `include` resolves linked services (title + slug are enough for links).
    const { items } = await client.getEntries<TypeProjectSkeleton>({
      content_type: 'project',
      order: ['-fields.date', '-sys.createdAt'],
      include: 1,
    });
    return items as TypeProject[];
  } catch (error) {
    console.error('[contentful] Failed to fetch projects', error);
    return [];
  }
});

const fetchTestimonials = cache(async (): Promise<TypeTestimonial[]> => {
  try {
    const client = getContentfulClient();
    const { items } = await client.getEntries<TypeTestimonialSkeleton>({
      content_type: 'testimonial',
      order: ['-sys.createdAt'],
      include: 0,
    });
    return items as TypeTestimonial[];
  } catch (error) {
    console.error('[contentful] Failed to fetch testimonials', error);
    return [];
  }
});

const fetchSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const client = getContentfulClient();
    const { items } = await client.getEntries<TypeSiteSettingsSkeleton>({
      content_type: 'siteSettings',
      limit: 1,
    });
    return toSiteSettings((items[0] as TypeSiteSettings) ?? null);
  } catch (error) {
    console.error('[contentful] Failed to fetch site settings', error);
    return toSiteSettings(null);
  }
});

export const getServices = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchServices()).map((service) => localizeService(service, locale)))
);

export const getProjects = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchProjects()).map((project) => localizeProject(project, locale)))
);

export const getTestimonials = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchTestimonials()).map((item) => localizeTestimonial(item, locale)))
);

/** The single "Site Settings" entry, as plain data. Empty when missing or unreachable. */
export const getSiteSettings = cache(async (locale: Locale = 'lv') =>
  localizeSiteSettings(await fetchSiteSettings(), locale)
);

export const getServiceBySlug = cache(
  async (slug: string, locale: Locale = 'lv'): Promise<TypeService | null> => {
    const service = (await fetchServices()).find((item) => item.fields.slug === slug);
    return service ? localizeService(service, locale) : null;
  }
);

export const getProjectBySlug = cache(
  async (slug: string, locale: Locale = 'lv'): Promise<TypeProject | null> => {
    const project = (await fetchProjects()).find((item) => item.fields.slug === slug);
    return project ? localizeProject(project, locale) : null;
  }
);
