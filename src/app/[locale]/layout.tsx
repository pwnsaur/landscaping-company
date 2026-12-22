import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata } from 'next';
import { Nunito, Source_Serif_4 } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import AppShell from '@/components/AppShell';
import ImageWarmup from '@/components/ImageWarmup';
import Providers from '@/components/Providers';
import JsonLd from '@/components/seo/JsonLd';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import { LOCALE_TAGS, routing } from '@/i18n/routing';
import { getProjects, getServices, getSiteSettings } from '@/lib/contentfulData';
import type { ImagePreset } from '@/lib/imagePresets';
import { mosaicSpans } from '@/lib/mosaic';
import { getSchemaCopy } from '@/lib/schemaCopy';
import { defaultOgImage, getSiteUrl, isLaunched, SITE_NAME } from '@/lib/site';
import { businessSchema } from '@/lib/structuredData';
import type { TypeProject, TypeService } from '@/types/contentfulTypes';
import { getAssetImageData } from '@/utils/contentfulAsset';
import type { WarmImage } from '@/utils/imageWarmup';

const nunito = Nunito({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-nunito',
});

/**
 * Headings. Whatever replaces it must draw Latvian and Cyrillic correctly: many serifs on
 * Google Fonts don't (Newsreader and EB Garamond misplace the macrons of Ā, Ē, Ī, Ū).
 * The "Typography" section of /design-system shows the letters to check. One static weight
 * is about 40 KB; the variable file with optical sizes is 220 KB. Cyrillic files load only
 * on pages that use them.
 */
const sourceSerif = Source_Serif_4({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  display: 'swap',
  variable: '--font-source-serif',
});

/** What the first screens of the listing pages show: two rows of projects, two services. */
const WARM_PROJECTS = 5;
const WARM_SERVICES = 2;

const getWarmImages = async (): Promise<WarmImage[]> => {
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

  return [
    ...projects
      .slice(0, WARM_PROJECTS)
      .flatMap((project, index) => warm(project, spans[index] === 4 ? 'card' : 'cardLarge')),
    ...services.slice(0, WARM_SERVICES).flatMap((service) => warm(service, 'cardLarge')),
    ...(settings.aboutImage ? [{ src: settings.aboutImage.src, preset: 'cover' } as const] : []),
  ];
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

  const [warmImages, siteSettings, schemaCopy] = await Promise.all([
    getWarmImages(),
    getSiteSettings(locale),
    getSchemaCopy(locale),
  ]);

  return (
    <html
      lang={locale}
      className={`${nunito.variable} ${sourceSerif.variable}`}
      data-scroll-behavior='smooth'
    >
      <body>
        <JsonLd data={businessSchema(locale, schemaCopy, siteSettings)} />
        <NextIntlClientProvider>
          <Providers>
            <SiteSettingsProvider value={siteSettings}>
              <AppShell>{children}</AppShell>
            </SiteSettingsProvider>
            <ImageWarmup images={warmImages} />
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
