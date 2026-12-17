import type { Metadata } from 'next';

import HomePageClient from '@/app/page-client';
import HomeSections from '@/components/home/HomeSections';
import { getProjects } from '@/lib/contentfulData';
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

const HomePage = async () => {
  const projects = await getProjects();

  return (
    <HomePageClient>
      <HomeSections featuredProjects={projects.slice(0, FEATURED_PROJECT_COUNT)} />
    </HomePageClient>
  );
};

export default HomePage;
