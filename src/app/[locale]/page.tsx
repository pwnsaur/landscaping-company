import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Hero from '@/components/home/Hero';
import HomeSections from '@/components/home/HomeSections';
import { Page } from '@/design-system';
import { getProjects, getServices } from '@/lib/contentfulData';
import { pageMetadata } from '@/lib/site';
import { getAssetImageData } from '@/utils/contentfulAsset';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('home');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/',
    absoluteTitle: true,
  });
};

export const revalidate = 900;

const FEATURED_PROJECT_COUNT = 3;

const Home = async () => {
  const locale = await getLocale();
  const [projects, services] = await Promise.all([
    getProjects(locale),
    getServices(locale),
  ]);

  return (
    <HomePage flush>
      <Hero />
      <HomeSections
        services={services.map(({ sys, fields }) => ({
          id: sys.id,
          title: fields.title,
          excerpt: fields.excerpt,
          href: `/services/${fields.slug}`,
          imageSrc: getAssetImageData(fields.coverImage)?.src,
        }))}
        featuredProjects={projects.slice(0, FEATURED_PROJECT_COUNT)}
      />
    </HomePage>
  );
};

export default Home;

/** Sections on this page set their own spacing. */
const HomePage = styled(Page)`
  gap: 0;
`;
