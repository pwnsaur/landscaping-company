import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import type { Metadata } from 'next';
import { Newsreader, Nunito } from 'next/font/google';

import heroImage from '@/assets/bacgroundImageThree.jpg';
import aboutImage from '@/assets/cato.jpg';
import AppShell from '@/components/AppShell';
import ImageWarmup from '@/components/ImageWarmup';
import Providers from '@/components/Providers';
import JsonLd from '@/components/seo/JsonLd';
import { getProjects, getServices } from '@/lib/contentfulData';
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
  const [projects, services] = await Promise.all([getProjects(), getServices()]);
  const cardImages = [...projects.slice(0, WARM_CARD_COUNT), ...services.slice(0, WARM_CARD_COUNT)]
    .map((entry) => getAssetImageData(entry.fields.coverImage)?.src)
    .filter((src): src is string => Boolean(src))
    .map((src): WarmImage => ({ src, preset: 'card' }));

  return [
    ...cardImages,
    { src: aboutImage, preset: 'aboutHero' },
    { src: heroImage, preset: 'homeHero' },
  ];
};

type Props = {
  children: React.ReactNode;
};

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
  const warmImages = await getWarmImages();

  return (
    <html
      lang='lv'
      className={`${nunito.variable} ${newsreader.variable}`}
      data-scroll-behavior='smooth'
    >
      <body>
        <JsonLd data={businessSchema()} />
        <Providers>
          <AppShell>{children}</AppShell>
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
