import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ClosingCta from '@/components/page/ClosingCta';
import EmptyState from '@/components/page/EmptyState';
import PageIntro from '@/components/page/PageIntro';
import ProjectFilter from '@/components/projects/ProjectFilter';
import ProjectMosaic from '@/components/projects/ProjectMosaic';
import { Container, Page, Stack } from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import { getProjects } from '@/lib/contentfulData';
import { getCategoryOptions } from '@/lib/projects';
import { pageMetadata } from '@/lib/site';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('projects');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/projects',
  });
};

export const revalidate = 900;

const ProjectsPage = async () => {
  const locale = await getLocale();
  const [projects, t, tCategory, common] = await Promise.all([
    getProjects(locale),
    getTranslations('projects'),
    getTranslations('categories'),
    getTranslations('common'),
  ]);

  const categories = getCategoryOptions(projects, (category) => localizeCategory(tCategory, category));
  const shownLabels = Object.fromEntries(
    [projects.length, ...categories.map(({ count }) => count)].map((count) => [count, t('shown', { count })])
  );

  return (
    <Page>
      <Container>
        <Stack gap={14}>
          <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
          {projects.length > 0 && (
            <ProjectFilter categories={categories} total={projects.length} shownLabels={shownLabels}>
              <ProjectMosaic projects={projects} isListing />
            </ProjectFilter>
          )}
        </Stack>
      </Container>

      {projects.length === 0 && <EmptyState>{t('empty')}</EmptyState>}

      <ClosingCta
        title={t('ctaTitle')}
        text={t('ctaText')}
        href='/contacts'
        label={common('contactUs')}
      />
    </Page>
  );
};

export default ProjectsPage;
