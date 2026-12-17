import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata } from 'next';
import { Newsreader, Nunito } from 'next/font/google';

import heroImage from '@/assets/bacgroundImageThree.jpg';
import AppShell from '@/components/AppShell';
import ImageWarmup from '@/components/ImageWarmup';
import Providers from '@/components/Providers';
import JsonLd from '@/components/seo/JsonLd';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import { getProjects, getServices, getSiteSettings } from '@/lib/contentfulData';
import { DEFAULT_OG_IMAGE, getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';
import { businessSchema } from '@/lib/structuredData';
import { getAssetImageData } from '@/utils/contentfulAsset';
import type { WarmImage } from '@/utils/imageWarmup';

const nunito = Nunito({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-nunito',
});

const newsreader = Newsreader({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-newsreader',
});

// Listing pages show 3 cards per row; warm the first two rows.
const WARM_CARD_COUNT = 6;

const getWarmImages = async (): Promise<WarmImage[]> => {
  const [projects, services, settings] = await Promise.all([
    getProjects(),
    getServices(),
    getSiteSettings(),
  ]);
  const cardImages = [...projects.slice(0, WARM_CARD_COUNT), ...services.slice(0, WARM_CARD_COUNT)]
    .map((entry) => getAssetImageData(entry.fields.coverImage)?.src)
    .filter((src): src is string => Boolean(src))
    .map((src): WarmImage => ({ src, preset: 'card' }));

  return [
    ...cardImages,
    ...(settings.aboutImage ? [{ src: settings.aboutImage.src, preset: 'aboutHero' } as const] : []),
    { src: heroImage, preset: 'homeHero' },
  ];
};

type Props = {
  children: React.ReactNode;
};

// The layout reads Contentful (contact details, image warm-up), so every page refreshes
// at least every 15 minutes, even pages that fetch nothing themselves (about, contacts).
export const revalidate = 900;

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    locale: 'lv_LV',
    siteName: SITE_NAME,
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    images: [DEFAULT_OG_IMAGE.url],
  },
  formatDetection: {
    telephone: false,
  },
};

const RootLayout = async ({ children }: Props) => {
  const [warmImages, siteSettings] = await Promise.all([getWarmImages(), getSiteSettings()]);

  return (
    <html
      lang='lv'
      className={`${nunito.variable} ${newsreader.variable}`}
      data-scroll-behavior='smooth'
    >
      <body>
        <JsonLd data={businessSchema(siteSettings)} />
        <Providers>
          <SiteSettingsProvider value={siteSettings}>
            <AppShell>{children}</AppShell>
          </SiteSettingsProvider>
          <ImageWarmup images={warmImages} />
          {/* Cookieless page views and real-user Core Web Vitals (enable both in the Vercel dashboard). */}
          <Analytics />
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
