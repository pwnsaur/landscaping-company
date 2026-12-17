import type { Metadata } from 'next';

import HomePageClient from '@/app/page-client';
import HomeSections from '@/components/home/HomeSections';
import { getProjects } from '@/lib/contentfulData';

export const metadata: Metadata = {
  title: 'Sākums',
  description: 'Ainavu darbu uzņēmums Brasika — projektēšana, ierīkošana un kopšana. Ilgtspējīgas ainavas, kas kalpo ilgi.',
};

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
