import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import HomePageClient from '@/app/[locale]/page-client';
import HomeSections from '@/components/home/HomeSections';
import { getProjects, getTestimonials } from '@/lib/contentfulData';
import { pageMetadata } from '@/lib/site';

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

const HomePage = async () => {
  const locale = await getLocale();
  const [projects, testimonials] = await Promise.all([
    getProjects(locale),
    getTestimonials(locale),
  ]);
  const projectSlugs = new Map(projects.map((project) => [project.sys.id, project.fields.slug]));

  return (
    <HomePageClient>
      <HomeSections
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
    </HomePageClient>
  );
};

export default HomePage;
