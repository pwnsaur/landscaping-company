import { getTranslations } from 'next-intl/server';

import { LOCALE_TAGS, localizedPath, routing, type Locale } from '@/i18n/routing';

/** Site-wide identity used for metadata, structured data and the sitemap. */

export const SITE_NAME = 'Brasika';

/**
 * Absolute origin of the site. Set NEXT_PUBLIC_SITE_URL to the real domain;
 * on Vercel it falls back to the project's production domain.
 */
export const getSiteUrl = (): string => {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return 'http://localhost:4000';
};

/**
 * True once the site runs on its own domain. Until then (localhost, *.vercel.app) pages
 * ask search engines not to index them, so placeholder content never ends up in Google.
 * Adding the real domain in Vercel turns indexing on with the next deploy.
 */
export const isLaunched = (siteUrl = getSiteUrl()) => {
  const { hostname } = new URL(siteUrl);
  return hostname !== 'localhost' && !hostname.endsWith('.vercel.app');
};

export const absoluteUrl = (path: string) => `${getSiteUrl()}${path}`;

/**
 * Link-preview image straight from Contentful's image API, cropped to the
 * 1200×630 size social networks expect.
 */
export const contentfulOgImage = (src: string) => ({
  url: `${src}?w=1200&h=630&fit=fill&f=center&fm=jpg&q=80`,
  width: 1200,
  height: 630,
});

/** Default preview image (public/og-image.jpg: the home hero cropped to 1200×630). */
export const defaultOgImage = (alt: string) => ({
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt,
});

/** hreflang links for a path: every locale plus `x-default` (Latvian). */
export const languageAlternates = (path: string) => ({
  ...Object.fromEntries(routing.locales.map((locale) => [locale, localizedPath(locale, path)])),
  'x-default': path,
});

type PageMetadataInput = {
  locale: Locale;
  title: string;
  description: string;
  /** Path of the page without the locale, e.g. `/projects/my-project`. */
  path: string;
  /** Preview image; defaults to the site-wide image (public/og-image.jpg). */
  image?: { url: string; width: number; height: number; alt?: string };
  /** Use the title as-is instead of the "%s | Brasika" template (home page). */
  absoluteTitle?: boolean;
  type?: 'website' | 'article';
};

/**
 * Complete metadata for a page in one locale: canonical URL, hreflang alternates,
 * Open Graph and Twitter cards. Next.js replaces `openGraph` wholesale per page,
 * so every page builds the full object here instead of relying on the layout.
 */
export const pageMetadata = async ({
  locale,
  title,
  description,
  path,
  image,
  absoluteTitle = false,
  type = 'website',
}: PageMetadataInput) => {
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const previewImage = image ?? defaultOgImage(t('ogImageAlt'));
  const url = localizedPath(locale, path);
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      locale: LOCALE_TAGS[locale].og,
      alternateLocale: routing.locales
        .filter((other) => other !== locale)
        .map((other) => LOCALE_TAGS[other].og),
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url,
      images: [previewImage],
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: fullTitle,
      description,
      images: [previewImage.url],
    },
  };
};
