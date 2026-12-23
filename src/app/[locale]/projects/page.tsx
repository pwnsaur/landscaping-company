import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import ClosingCta from '@/components/page/ClosingCta';
import EmptyState from '@/components/page/EmptyState';
import PageIntro from '@/components/page/PageIntro';
import ProjectFilter from '@/components/projects/ProjectFilter';
import ProjectWalk from '@/components/projects/ProjectWalk';
import { color, Container, Page, Stack, tokens } from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import Texts from '@/i18n/Texts';
import { besideBar, gradientOf, type Stop } from '@/lib/besideBar';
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
    <Texts of={['projects']}>
      <Day {...besideBar(LIGHT)}>
        <Container>
          <Stack gap='apart'>
            <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
            {projects.length > 0 && (
              <ProjectFilter categories={categories} total={projects.length} shownLabels={shownLabels}>
                <ProjectWalk projects={projects} />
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
      </Day>
    </Texts>
  );
};

export default ProjectsPage;

const LIGHT: Stop[] = [
  { at: 0, rem: 38, colour: 'transparent' },
  { at: 0.36, colour: tokens.color.day.shade },
  { at: 0.44, colour: tokens.color.day.shade },
  { at: 0.68, colour: tokens.color.day.sun },
  { at: 1, rem: -32, colour: tokens.color.scene.dawn },
];

/**
 * The light over the walk: morning at the first gardens, shade under the trees, afternoon sun, and
 * then straight into the evening of `ClosingCta`, whose sky starts out clear and lets it through.
 */
const Day = styled(Page)`
  /* On the deeper colours the quiet text needs a little more, and the handles tint whatever light they stand in. */
  --color-text-subtle: ${color.text.muted};
  --color-action-handle: color-mix(in srgb, ${color.accent.default} 22%, transparent);
  --color-action-handle-hover: color-mix(in srgb, ${color.accent.default} 38%, transparent);

  background: ${gradientOf(LIGHT)};
`;
