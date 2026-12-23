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
 * Russian copy (see src/lib/translation). Every function is
 * wrapped in React `cache`, so a page and the layout share one request per render.
 */

/** Contentful returns 100 entries unless asked for more, and says nothing about the rest. This is its maximum. */
const ALL = 1000;

/**
 * Runs a query. On the live site a failure is passed on: Next.js then keeps serving the last
 * good version of the page and tries again later, instead of replacing it with an empty one
 * (and a build fails, so the previous deployment stays up). In development and tests the
 * page renders without the content.
 */
const query = async <T>(what: string, load: () => Promise<T>, fallback: T): Promise<T> => {
  try {
    return await load();
  } catch (error) {
    console.error(`[contentful] Failed to fetch ${what}`, error);
    if (process.env.NODE_ENV === 'production') throw error;
    return fallback;
  }
};

const fetchServices = cache(() =>
  query<TypeService[]>(
    'services',
    async () => {
      // `order` is set by the editor; services without it go last, alphabetically.
      const { items } = await getContentfulClient().getEntries<TypeServiceSkeleton>({
        content_type: 'service',
        order: ['fields.order', 'fields.title'],
        limit: ALL,
      });
      return items as TypeService[];
    },
    []
  )
);

const fetchProjects = cache(() =>
  query<TypeProject[]>(
    'projects',
    async () => {
      // Newest first; `include` resolves linked services (title + slug are enough for links).
      const { items } = await getContentfulClient().getEntries<TypeProjectSkeleton>({
        content_type: 'project',
        order: ['-fields.date', '-sys.createdAt'],
        limit: ALL,
        include: 1,
      });
      return items as TypeProject[];
    },
    []
  )
);

const fetchTestimonials = cache(() =>
  query<TypeTestimonial[]>(
    'testimonials',
    async () => {
      const { items } = await getContentfulClient().getEntries<TypeTestimonialSkeleton>({
        content_type: 'testimonial',
        order: ['-sys.createdAt'],
        limit: ALL,
        include: 0,
      });
      return items as TypeTestimonial[];
    },
    []
  )
);

const fetchSiteSettings = cache(() =>
  query<SiteSettings>(
    'site settings',
    async () => {
      const { items } = await getContentfulClient().getEntries<TypeSiteSettingsSkeleton>({
        content_type: 'siteSettings',
        limit: 1,
      });
      return toSiteSettings((items[0] as TypeSiteSettings) ?? null);
    },
    toSiteSettings(null)
  )
);

export const getServices = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchServices()).map((service) => localizeService(service, locale)))
);

export const getProjects = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchProjects()).map((project) => localizeProject(project, locale)))
);

export const getTestimonials = cache(async (locale: Locale = 'lv') =>
  Promise.all((await fetchTestimonials()).map((item) => localizeTestimonial(item, locale)))
);

/** The single "Site Settings" entry, as plain data. Empty when missing. */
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
