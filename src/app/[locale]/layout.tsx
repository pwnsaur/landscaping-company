import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { preload } from 'react-dom';

import AppShell from '@/components/AppShell';
import PhotoPreviewsProvider from '@/components/page/PhotoPreviewsProvider';
import Providers from '@/components/Providers';
import ScriptsAgain from '@/components/ScriptsAgain';
import JsonLd from '@/components/seo/JsonLd';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import SiteWarmup from '@/components/SiteWarmup';
import { fontFilesFor, tokens } from '@/design-system';
import { LOCALE_TAGS, routing } from '@/i18n/routing';
import Texts from '@/i18n/Texts';
import { getAssetImageData } from '@/lib/contentfulAsset';
import { getProjects, getServices, getSiteSettings } from '@/lib/contentfulData';
import type { ImagePreset } from '@/lib/imagePresets';
import { MAIN_PAGES } from '@/lib/mainPages';
import { getPhotoPreviews } from '@/lib/photoPreviews';
import { getSchemaCopy } from '@/lib/schemaCopy';
import { defaultOgImage, getSiteUrl, isLaunched, SITE_NAME } from '@/lib/site';
import { businessSchema } from '@/lib/structuredData';
import type { ListedProject, TypeService } from '@/types/contentfulTypes';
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
  const [projects, services] = await Promise.all([getProjects(), getServices()]);
  const warm = (entry: ListedProject | TypeService, preset: ImagePreset): WarmImage[] => {
    const image = getAssetImageData(entry.fields.coverImage);
    return image ? [{ src: image.src, preset }] : [];
  };

  const first = { projects: projects.slice(0, WARM_PROJECTS), services: services.slice(0, WARM_SERVICES) };

  return {
    paths: [
      ...MAIN_PAGES.map(({ path }) => path),
      ...first.projects.map(({ fields }) => `/projects/${fields.slug}`),
      ...first.services.map(({ fields }) => `/services/${fields.slug}`),
    ],
    images: [
      // As their pages show them: ProjectWalk and ServiceChapters.
      ...first.projects.flatMap((entry) => warm(entry, 'cardLarge')),
      ...first.services.flatMap((entry) => warm(entry, 'chapter')),
    ],
    photos: [...projects, ...services]
      .map(({ fields }) => getAssetImageData(fields.coverImage)?.src)
      .filter((src) => src !== undefined),
  };
};

const yearInLatvia = () =>
  Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Riga' }).format(new Date()));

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
/** `cover`: on a phone held sideways the page goes on beside the camera (`layout.gutter` keeps words clear of it). */
export const viewport: Viewport = { themeColor: tokens.color.bg.canvas, viewportFit: 'cover' };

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

  const [ahead, siteSettings, latvianSettings, schemaCopy] = await Promise.all([
    getAhead(),
    getSiteSettings(locale),
    getSiteSettings('lv'),
    getSchemaCopy(locale),
  ]);

  const previews = await getPhotoPreviews(ahead.photos);

  return (
    <html lang={locale}>
      <head>
        <ScriptsAgain />
      </head>
      <body>
        <JsonLd data={businessSchema(locale, schemaCopy, siteSettings, latvianSettings.hours)} />
        <Texts>
          <Providers>
            <SiteSettingsProvider value={siteSettings}>
              <PhotoPreviewsProvider previews={previews}>
                <AppShell year={yearInLatvia()}>{children}</AppShell>
              </PhotoPreviewsProvider>
            </SiteSettingsProvider>
            <SiteWarmup paths={ahead.paths} images={ahead.images} />
            {/* Cookieless page views and real-user Core Web Vitals (enable both in the Vercel dashboard). */}
            <Analytics />
            <SpeedInsights />
          </Providers>
        </Texts>
      </body>
    </html>
  );
};

export default RootLayout;
