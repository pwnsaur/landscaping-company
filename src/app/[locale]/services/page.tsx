import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ClosingCta from '@/components/page/ClosingCta';
import EmptyState from '@/components/page/EmptyState';
import PageIntro from '@/components/page/PageIntro';
import ServiceChapters from '@/components/services/ServiceChapters';
import { Container, Page } from '@/design-system';
import Texts from '@/i18n/Texts';
import { getProjects, getServices } from '@/lib/contentfulData';
import { getProjectsForService } from '@/lib/projects';
import { pageMetadata } from '@/lib/site';
import { getAssetImageData } from '@/utils/contentfulAsset';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('services');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/services',
  });
};

export const revalidate = 900;

const PROJECTS_PER_SERVICE = 2;

const ServicesPage = async () => {
  const locale = await getLocale();
  const [services, projects, t, common] = await Promise.all([
    getServices(locale),
    getProjects(locale),
    getTranslations('services'),
    getTranslations('common'),
  ]);

  // Each project is mentioned once, so five services point to ten different places.
  const mentioned = new Set<string>();
  const chapters = services.map(({ sys, fields }) => {
    const examples = getProjectsForService(sys.id, projects)
      .filter((project) => !mentioned.has(project.sys.id))
      .slice(0, PROJECTS_PER_SERVICE);
    examples.forEach((project) => mentioned.add(project.sys.id));

    return {
      slug: fields.slug,
      title: fields.title,
      excerpt: fields.excerpt,
      imageSrc: getAssetImageData(fields.coverImage)?.src,
      projects: examples.map((project) => ({
        slug: project.fields.slug,
        title: project.fields.title,
      })),
    };
  });

  return (
    <Texts of={['services']}>
      <Page>
        <Container>
          <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
        </Container>

        {chapters.length > 0 ? (
          <Container>
            <ServiceChapters services={chapters} />
          </Container>
        ) : (
          <EmptyState>{t('empty')}</EmptyState>
        )}

        <ClosingCta
          title={t('ctaTitle')}
          text={t('ctaText')}
          href='/contacts'
          label={common('contactUs')}
        />
      </Page>
    </Texts>
  );
};

export default ServicesPage;
