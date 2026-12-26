import type { AssetFile } from 'contentful';
import { unstable_cache } from 'next/cache';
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
import type { Fields } from '@/lib/translation/units';
import {
  type ListedProject,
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
 * Russian copy (see src/lib/translation). All pages share one copy of the content (`shared`).
 */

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

/** On everything that shows content. The webhook marks it as old (`api/revalidate`). */
export const CONTENT_TAG = 'content';

/**
 * One copy of the content for all pages: whoever needs it first, or first after 15 minutes, asks
 * Contentful, and the others read what was kept. A page made again waits for the new copy; if Contentful
 * fails then, it gets the old one. Vercel carries the store from one deployment to the next, so every
 * build begins its own: it must not publish what an earlier one was told. Next.js keeps nothing over
 * 2 MB (some 3000 projects here); from there on every page asks for itself.
 * In development every reload asks.
 */
const shared = <Args extends string[], T>(name: string, load: (...args: Args) => Promise<T>) =>
  cache(
    process.env.NODE_ENV === 'production'
      ? unstable_cache(load, ['content', process.env.BUILD_STARTED ?? '', name], {
          tags: [CONTENT_TAG],
          revalidate: 900,
        })
      : load
  );

type Linked = { sys: { id: string }; fields?: Fields };

/** What the site reads of an entry or a photo that another entry links to. */
const slimLink = ({ sys, fields }: Linked) => {
  if (!fields) return { sys };
  const file = fields.file as AssetFile | undefined;
  return {
    sys: { id: sys.id },
    fields: file
      ? { description: fields.description, file: { url: file.url, details: file.details } }
      : { title: fields.title, slug: fields.slug },
  };
};

const slimValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(slimValue);
  if (!value || typeof value !== 'object') return value;
  return 'sys' in value ? slimLink(value as Linked) : slimFields(value as Fields);
};

const slimFields = (fields: Fields): Fields =>
  Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, slimValue(value)]));

/** Contentful sends a linked entry whole, the full text of a service with every project, and a text may link in a circle. */
const slim = <T extends TypeProject | TypeService | TypeTestimonial>({ sys, fields }: T) =>
  ({ sys: { id: sys.id, updatedAt: sys.updatedAt }, fields: slimFields(fields) }) as unknown as T;

/** All entries, however many: Contentful gives 100 at a time unless asked for more, 1000 at most, and says nothing about the rest. */
const PER_ANSWER = 1000;

const fetchAll = async <T>(ask: (skip: number) => Promise<{ items: unknown[]; total: number }>) => {
  const { items, total } = await ask(0);
  const skips = Array.from({ length: Math.ceil(total / PER_ANSWER) }, (_, index) => index * PER_ANSWER);
  const rest = await Promise.all(skips.slice(1).map(ask));
  return [items, ...rest.map((answer) => answer.items)].flat() as T[];
};

const fetchServices = shared('services', () =>
  query<TypeService[]>(
    'services',
    async () => {
      // `order` is set by the editor; services without it go last, alphabetically.
      const services = await fetchAll<TypeService>((skip) =>
        getContentfulClient().getEntries<TypeServiceSkeleton>({
          content_type: 'service',
          order: ['fields.order', 'fields.title'],
          limit: PER_ANSWER,
          skip,
        })
      );
      return services.map(slim);
    },
    []
  )
);

/** What lists and cards show. The text and the photos of one project: `fetchProject`. */
const fetchProjects = shared('projects', () =>
  query<ListedProject[]>(
    'projects',
    async () => {
      // Newest first; `include` resolves linked services (title + slug are enough for links).
      const projects = await fetchAll<TypeProject>((skip) =>
        getContentfulClient().getEntries<TypeProjectSkeleton>({
          content_type: 'project',
          select: [
            'sys',
            'fields.title',
            'fields.slug',
            'fields.coverImage',
            'fields.date',
            'fields.category',
            'fields.services',
          ],
          order: ['-fields.date', '-sys.createdAt'],
          limit: PER_ANSWER,
          skip,
          include: 1,
        })
      );
      return projects.map(slim);
    },
    []
  )
);

const fetchProject = shared('project', (slug: string) =>
  query<TypeProject | null>(
    `project ${slug}`,
    async () => {
      const { items } = await getContentfulClient().getEntries<TypeProjectSkeleton>({
        content_type: 'project',
        'fields.slug': slug,
        limit: 1,
        include: 1,
      });
      return items[0] ? slim(items[0] as TypeProject) : null;
    },
    null
  )
);

const fetchTestimonials = shared('testimonials', () =>
  query<TypeTestimonial[]>(
    'testimonials',
    async () => {
      const testimonials = await fetchAll<TypeTestimonial>((skip) =>
        getContentfulClient().getEntries<TypeTestimonialSkeleton>({
          content_type: 'testimonial',
          order: ['-sys.createdAt'],
          limit: PER_ANSWER,
          skip,
          include: 0,
        })
      );
      return testimonials.map(slim);
    },
    []
  )
);

const fetchSiteSettings = shared('site settings', () =>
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
    const project = await fetchProject(slug);
    return project ? localizeProject(project, locale) : null;
  }
);
