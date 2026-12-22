import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Hero from '@/components/home/Hero';
import HomeSections from '@/components/home/HomeSections';
import { Page } from '@/design-system';
import { getProjects, getServices, getTestimonials } from '@/lib/contentfulData';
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
const TESTIMONIAL_COUNT = 3;

const Home = async () => {
  const locale = await getLocale();
  const [projects, services, testimonials] = await Promise.all([
    getProjects(locale),
    getServices(locale),
    getTestimonials(locale),
  ]);
  const projectSlugs = new Map(projects.map((project) => [project.sys.id, project.fields.slug]));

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
        testimonials={testimonials.slice(0, TESTIMONIAL_COUNT).map((testimonial) => {
          const slug = testimonial.fields.project && projectSlugs.get(testimonial.fields.project.sys.id);
          return {
            id: testimonial.sys.id,
            quote: testimonial.fields.quote,
            author: testimonial.fields.author,
            context: testimonial.fields.context,
            projectHref: slug ? `/projects/${slug}` : undefined,
          };
        })}
      />
    </HomePage>
  );
};

export default Home;

/** Sections on this page set their own spacing. */
const HomePage = styled(Page)`
  gap: 0;
`;
