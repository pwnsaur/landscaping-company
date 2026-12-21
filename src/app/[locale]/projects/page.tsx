import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ListingPageTemplate from '@/components/page/ListingPageTemplate';
import ProjectCard from '@/components/ProjectCard';
import ProjectFilter from '@/components/projects/ProjectFilter';
import { Grid, Reveal } from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import { getProjects } from '@/lib/contentfulData';
import { categorySlug, getCategoryOptions } from '@/lib/projects';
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

  return (
    <ListingPageTemplate
      eyebrow={t('eyebrow')}
      title={t('title')}
      lead={t('lead')}
      items={projects}
      renderItem={(project, index) => (
        <ProjectCard key={project.sys.id} project={project} priority={index === 0} />
      )}
      content={
        <ProjectFilter
          categories={getCategoryOptions(projects, (category) => localizeCategory(tCategory, category))}
          total={projects.length}
        >
          <Grid>
            {projects.map((project, index) => (
              <Reveal
                key={project.sys.id}
                data-category={project.fields.category ? categorySlug(project.fields.category) : ''}
              >
                <ProjectCard project={project} priority={index === 0} />
              </Reveal>
            ))}
          </Grid>
        </ProjectFilter>
      }
      emptyStateText={t('empty')}
      cta={{
        title: t('ctaTitle'),
        text: t('ctaText'),
        href: '/contacts',
        label: common('contactUs'),
      }}
    />
  );
};

export default ProjectsPage;
