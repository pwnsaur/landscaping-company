import type { Metadata } from 'next';
import { Newsreader, Nunito } from 'next/font/google';

import heroImage from '@/assets/bacgroundImageThree.jpg';
import aboutImage from '@/assets/cato.jpg';
import AppShell from '@/components/AppShell';
import ImageWarmup from '@/components/ImageWarmup';
import Providers from '@/components/Providers';
import { getProjects, getServices } from '@/lib/contentfulData';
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
  title: {
    default: 'Brasika',
    template: 'Brasika | %s',
  },
  description: 'Brasika — ainavu darbu uzņēmums. Projektēšana, ierīkošana un kopšana.',
};

const RootLayout = async ({ children }: Props) => {
  const warmImages = await getWarmImages();

  return (
    <html lang='lv' className={`${nunito.variable} ${newsreader.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
          <ImageWarmup images={warmImages} />
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
