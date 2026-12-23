import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import ClosingCta from '@/components/page/ClosingCta';
import EmptyState from '@/components/page/EmptyState';
import PageIntro from '@/components/page/PageIntro';
import ProjectFilter from '@/components/projects/ProjectFilter';
import ProjectWalk from '@/components/projects/ProjectWalk';
import { color, Container, Page, Stack } from '@/design-system';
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
      <Day>
        <Container>
          <Stack gap={14}>
            <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
            {projects.length > 0 && (
              <ProjectFilter categories={categories} total={projects.length} shownLabels={shownLabels}>
                <ProjectWalk projects={projects} />
              </ProjectFilter>
            )}
          </Stack>
        </Container>
      </Day>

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

/** The light over the walk: morning at the first gardens, shade under the trees, gold in the afternoon. */
const Day = styled.div`
  width: 100%;
  background: linear-gradient(
    transparent 6%,
    color-mix(in srgb, ${color.scene.hillFar} 75%, transparent) 38%,
    color-mix(in srgb, ${color.scene.hillFar} 45%, transparent) 55%,
    color-mix(in srgb, ${color.scene.dawn} 60%, transparent) 80%,
    transparent
  );
`;
