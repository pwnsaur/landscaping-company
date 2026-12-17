/** Site-wide identity used for metadata, structured data and the sitemap. */

export const SITE_NAME = 'Brasika';

export const SITE_DESCRIPTION =
  'Brasika — ainavu darbu uzņēmums. Teritoriju plānošana, apstādījumi, segumi un kopšana ar skaidru plānu un ilgtspējīgu rezultātu.';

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
export const DEFAULT_OG_IMAGE = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: 'Brasika — ainavas, kas izskatās dabiski un kalpo ilgi',
};

type PageMetadataInput = {
  title: string;
  description: string;
  /** Path of the page, e.g. `/projects/my-project`. Used for the canonical URL. */
  path: string;
  /** Preview image; defaults to the site-wide image (public/og-image.jpg). */
  image?: { url: string; width: number; height: number; alt?: string };
  /** Use the title as-is instead of the "%s | Brasika" template (home page). */
  absoluteTitle?: boolean;
  type?: 'website' | 'article';
};

/**
 * Complete metadata for a page. Next.js replaces `openGraph` wholesale per page,
 * so every page builds the full object here instead of relying on the layout.
 */
export const pageMetadata = ({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  absoluteTitle = false,
  type = 'website',
}: PageMetadataInput) => ({
  title: absoluteTitle ? { absolute: title } : title,
  description,
  alternates: { canonical: path },
  openGraph: {
    type,
    locale: 'lv_LV',
    siteName: SITE_NAME,
    title: absoluteTitle ? title : `${title} | ${SITE_NAME}`,
    description,
    url: path,
    images: [image],
  },
  twitter: {
    card: 'summary_large_image' as const,
    title: absoluteTitle ? title : `${title} | ${SITE_NAME}`,
    description,
    images: [image.url],
  },
});
