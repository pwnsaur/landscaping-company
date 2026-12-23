import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { preload } from 'react-dom';

import AppShell from '@/components/AppShell';
import { seasonOf } from '@/components/landscape/growBranch';
import PhotoPreviewsProvider from '@/components/page/PhotoPreviewsProvider';
import Providers from '@/components/Providers';
import JsonLd from '@/components/seo/JsonLd';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import SiteWarmup from '@/components/SiteWarmup';
import { fontFilesFor, tokens } from '@/design-system';
import { LOCALE_TAGS, routing } from '@/i18n/routing';
import { getProjects, getServices, getSiteSettings } from '@/lib/contentfulData';
import type { ImagePreset } from '@/lib/imagePresets';
import { mosaicSpans } from '@/lib/mosaic';
import { getPhotoPreviews } from '@/lib/photoPreviews';
import { getSchemaCopy } from '@/lib/schemaCopy';
import { defaultOgImage, getSiteUrl, isLaunched, SITE_NAME } from '@/lib/site';
import { businessSchema } from '@/lib/structuredData';
import type { TypeProject, TypeService } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';
import type { WarmImage } from '@/utils/imageWarmup';

/** What the first screens of the listing pages show: two rows of projects, two services. */
const WARM_PROJECTS = 5;
const WARM_SERVICES = 2;

type Ahead = {
  /** Pages to fetch ahead. */
  paths: string[];
  /** Photos those pages show first. */
  images: WarmImage[];
  /** The main photo of every project, service and page. */
  photos: string[];
};

const getAhead = async (): Promise<Ahead> => {
  const [projects, services, settings] = await Promise.all([
    getProjects(),
    getServices(),
    getSiteSettings(),
  ]);
  const spans = mosaicSpans(projects.length);
  const warm = (entry: TypeProject | TypeService, preset: ImagePreset): WarmImage[] => {
    const image = getAssetImageData(entry.fields.coverImage);
    return image ? [{ src: image.src, preset }] : [];
  };

  const first = { projects: projects.slice(0, WARM_PROJECTS), services: services.slice(0, WARM_SERVICES) };

  return {
    paths: [
      ...['/projects', '/services', '/about', '/contacts'],
      ...first.projects.map(({ fields }) => `/projects/${fields.slug}`),
      ...first.services.map(({ fields }) => `/services/${fields.slug}`),
    ],
    images: [
      ...first.projects.flatMap((project, index) =>
        warm(project, spans[index] === 4 ? 'card' : 'cardLarge')
      ),
      ...first.services.flatMap((service) => warm(service, 'cardLarge')),
      ...(settings.aboutImage ? [{ src: settings.aboutImage.src, preset: 'cover' } as const] : []),
    ],
    photos: [
      ...[...projects, ...services].map(({ fields }) => getAssetImageData(fields.coverImage)?.src),
      settings.aboutImage?.src,
    ].filter((src) => src !== undefined),
  };
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// The layout reads Contentful (contact details, image warm-up), so every page refreshes
// at least every 15 minutes, even pages that fetch nothing themselves (about, contacts).
export const revalidate = 900;

/** Every page is built ahead of time in every language. */
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

/** Phones colour their own bars like the page. */
export const viewport: Viewport = { themeColor: tokens.color.bg.canvas };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const image = defaultOgImage(t('ogImageAlt'));

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description: t('siteDescription'),
    applicationName: SITE_NAME,
    ...(!isLaunched() && { robots: { index: false, follow: false } }),
    openGraph: {
      type: 'website',
      locale: LOCALE_TAGS[locale].og,
      siteName: SITE_NAME,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      images: [image.url],
    },
    formatDetection: {
      telephone: false,
    },
  };
};

const RootLayout = async ({ children, params }: Props) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  for (const file of fontFilesFor(locale)) {
    preload(file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  }

  const [ahead, siteSettings, schemaCopy] = await Promise.all([
    getAhead(),
    getSiteSettings(locale),
    getSchemaCopy(locale),
  ]);

  const previews = await getPhotoPreviews(ahead.photos);

  return (
    <html lang={locale}>
      <body>
        <JsonLd data={businessSchema(locale, schemaCopy, siteSettings)} />
        <NextIntlClientProvider>
          <Providers>
            <SiteSettingsProvider value={siteSettings}>
              <PhotoPreviewsProvider previews={previews}>
                <AppShell season={seasonOf(new Date().getMonth())}>{children}</AppShell>
              </PhotoPreviewsProvider>
            </SiteSettingsProvider>
            <SiteWarmup paths={ahead.paths} images={ahead.images} />
            {/* Cookieless page views and real-user Core Web Vitals (enable both in the Vercel dashboard). */}
            <Analytics />
            <SpeedInsights />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
};

export default RootLayout;
