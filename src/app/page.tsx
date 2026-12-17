import type { Metadata } from 'next';

import HomePageClient from '@/app/page-client';
import HomeSections from '@/components/home/HomeSections';
import { getProjects, getTestimonials } from '@/lib/contentfulData';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Brasika — ainavas, kas izskatās dabiski un kalpo ilgi',
  description:
    'Ainavu darbu uzņēmums Brasika — projektēšana, ierīkošana un kopšana. Ilgtspējīgas ainavas, kas kalpo ilgi.',
  path: '/',
  absoluteTitle: true,
});

export const revalidate = 900;

const FEATURED_PROJECT_COUNT = 3;
const TESTIMONIAL_COUNT = 3;

const HomePage = async () => {
  const [projects, testimonials] = await Promise.all([getProjects(), getTestimonials()]);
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
