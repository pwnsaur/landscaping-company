import type { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Gallery from '@/components/gallery/Gallery';
import Band from '@/components/page/Band';
import ClosingCta from '@/components/page/ClosingCta';
import FactList, { type Fact } from '@/components/page/FactList';
import PageIntro from '@/components/page/PageIntro';
import PhotoPreviewsProvider from '@/components/page/PhotoPreviewsProvider';
import Prose from '@/components/page/Prose';
import ProjectCover from '@/components/projects/ProjectCover';
import ProjectMosaic from '@/components/projects/ProjectMosaic';
import JsonLd from '@/components/seo/JsonLd';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import {
  Container,
  Inline,
  layout,
  media,
  Page,
  Reveal,
  space,
  Split,
  Stack,
  Text,
  TextLink,
  visuallyHidden,
} from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import { localizedPath } from '@/i18n/routing';
import { contactsAbout } from '@/lib/contactTopic';
import { getProjectBySlug, getProjects, getTestimonials } from '@/lib/contentfulData';
import { getPhotoPreviews } from '@/lib/photoPreviews';
import {
  categorySlug,
  formatProjectDate,
  getProjectServices,
  getRelatedProjects,
  getTestimonialsForProject,
} from '@/lib/projects';
import { contentfulOgImage, pageMetadata } from '@/lib/site';
import { breadcrumbSchema, projectSchema } from '@/lib/structuredData';
import { getAssetImageData, getResolvedAssets } from '@/utils/contentfulAsset';

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params;
  const locale = await getLocale();
  const [project, t] = await Promise.all([
    getProjectBySlug(slug, locale),
    getTranslations('projects'),
  ]);

  if (!project) {
    return { title: t('notFound') };
  }

  const { title, excerpt, coverImage } = project.fields;
  const cover = getAssetImageData(coverImage);

  return pageMetadata({
    locale,
    title,
    description: excerpt || t('fallbackDescription', { title }),
    path: `/projects/${slug}`,
    type: 'article',
    image: cover ? { ...contentfulOgImage(cover.src), alt: title } : undefined,
  });
};

export const revalidate = 900;
export const dynamicParams = true;

export const generateStaticParams = async () => {
  const projects = await getProjects();

  return projects
    .map((project) => project.fields.slug)
    .filter((slug): slug is string => typeof slug === 'string' && slug.length > 0)
    .map((slug) => ({ slug }));
};

const ProjectPage = async ({ params }: Props) => {
  const { slug } = await params;
  const locale = await getLocale();
  const [project, projects, testimonials, t, tCategory, nav, common] = await Promise.all([
    getProjectBySlug(slug, locale),
    getProjects(locale),
    getTestimonials(locale),
    getTranslations('projects'),
    getTranslations('categories'),
    getTranslations('nav'),
    getTranslations('common'),
  ]);

  if (!project) {
    notFound();
  }

  const { content, coverImage, title, images, excerpt, date, category } = project.fields;
  const coverImageData = getAssetImageData(coverImage);
  const projectImages = getResolvedAssets(images);
  const services = getProjectServices(project);
  const [testimonial] = getTestimonialsForProject(project.sys.id, testimonials);
  const related = getRelatedProjects(project, projects);
  const previews = await getPhotoPreviews(
    projectImages.flatMap((image) => getAssetImageData(image)?.src ?? [])
  );
  const projectDate = formatProjectDate(date, 'month', locale);
  const path = `/projects/${slug}`;

  const facts: Fact[] = [];

  if (category) {
    facts.push({
      label: t('category'),
      value: (
        <TextLink href={`/projects?kategorija=${categorySlug(category)}`} arrow='none'>
          {localizeCategory(tCategory, category)}
        </TextLink>
      ),
    });
  }

  if (projectDate) {
    facts.push({ label: t('completed'), value: <Text>{projectDate}</Text> });
  }

  if (services.length > 0) {
    facts.push({
      label: t('services'),
      value: (
        <Stack gap={1} align='start'>
          {services.map((service) => (
            <TextLink key={service.sys.id} href={`/services/${service.fields.slug}`} arrow='none'>
              {service.fields.title}
            </TextLink>
          ))}
        </Stack>
      ),
    });
  }

  return (
    <>
      <JsonLd
        data={[
          projectSchema({
            name: title,
            description: excerpt,
            path: localizedPath(locale, path),
            image: coverImageData?.src,
            date,
            locale,
          }),
          breadcrumbSchema([
            { name: nav('home'), path: localizedPath(locale, '/') },
            { name: nav('projects'), path: localizedPath(locale, '/projects') },
            { name: title, path: localizedPath(locale, path) },
          ]),
        ]}
      />
      <Page>
        <Opening>
          <Container>
            <Stack gap={8}>
              <div>
                <TextLink href='/projects' arrow='back'>
                  {common('allProjects')}
                </TextLink>
              </div>
              <PageIntro title={title} lead={excerpt} />
            </Stack>
          </Container>
          {coverImageData && (
            <ProjectCover src={coverImageData.src} alt={title} morphName={`project-${slug}`} />
          )}
        </Opening>

        <Container>
          <Split ratio={[0.8, 2.2]}>
            <Facts>
              <FactList facts={facts} />
            </Facts>
            <Reveal>
              <Prose document={content as Document} />
            </Reveal>
          </Split>
        </Container>

        {projectImages.length > 0 && (
          <Container as='section'>
            <HiddenHeading>{t('gallery')}</HiddenHeading>
            <PhotoPreviewsProvider previews={previews}>
              <Gallery images={projectImages} label={title} />
            </PhotoPreviewsProvider>
          </Container>
        )}

        {testimonial && (
          <Band crestTop>
            <Container>
              <HiddenHeading>{t('testimonial')}</HiddenHeading>
              <Reveal>
                <TestimonialQuote
                  size='lg'
                  quote={testimonial.fields.quote}
                  author={testimonial.fields.author}
                  context={testimonial.fields.context}
                />
              </Reveal>
            </Container>
          </Band>
        )}

        {related.projects.length > 0 && (
          <Container as='section'>
            <Stack gap={10}>
              <Inline justify='between' align='baseline' gap={6}>
                <Text variant='title'>{related.sameCategory ? t('similar') : t('other')}</Text>
                <TextLink href='/projects'>{common('allProjects')}</TextLink>
              </Inline>
              <ProjectMosaic projects={related.projects} />
            </Stack>
          </Container>
        )}

        <ClosingCta
          title={t('ctaTitle')}
          text={t('ctaText')}
          href={contactsAbout(slug)}
          label={common('contactUs')}
        />
      </Page>
    </>
  );
};

export default ProjectPage;

const Opening = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${space[12]};

  ${media.down('md')`
    gap: ${space[8]};
  `}
`;

/** Stays in view beside the description on wide screens; two short columns above it on small ones. */
const Facts = styled.div`
  ${media.down('lg')`
    dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    dl > * {
      align-content: start;
    }
  `}

  ${media.up('lg')`
    position: sticky;
    top: calc(${layout.navHeight} + ${space[8]});
  `}
`;

const HiddenHeading = styled.h2`
  ${visuallyHidden}
`;
