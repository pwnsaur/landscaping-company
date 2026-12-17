import { cache } from 'react';

import { getContentfulClient } from '@/lib/contentfulClient';
import { toSiteSettings, type SiteSettings } from '@/lib/siteSettings';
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

// Deduplicated per render (page + root layout both use it).
export const getServices = cache(async (): Promise<TypeService[]> => {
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

// Deduplicated per render (page + root layout both use it).
export const getProjects = cache(async (): Promise<TypeProject[]> => {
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

export const getServiceBySlug = cache(async (
  slug: string
): Promise<TypeService | null> => {
  try {
    const client = getContentfulClient();
    const { items } = await client.getEntries<TypeServiceSkeleton>({
      content_type: 'service',
      'fields.slug': slug,
      limit: 1,
    });
    return (items[0] as TypeService) || null;
  } catch (error) {
    console.error('[contentful] Failed to fetch service by slug', error);
    return null;
  }
});

export const getProjectBySlug = cache(async (
  slug: string
): Promise<TypeProject | null> => {
  try {
    const client = getContentfulClient();
    const { items } = await client.getEntries<TypeProjectSkeleton>({
      content_type: 'project',
      'fields.slug': slug,
      limit: 1,
    });
    return (items[0] as TypeProject) || null;
  } catch (error) {
    console.error('[contentful] Failed to fetch project by slug', error);
    return null;
  }
});

// Deduplicated per render (home + project pages).
export const getTestimonials = cache(async (): Promise<TypeTestimonial[]> => {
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

/** The single "Site Settings" entry, as plain data. Empty when missing or unreachable. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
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
