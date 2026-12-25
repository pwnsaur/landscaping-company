import type { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Gallery from '@/components/gallery/Gallery';
import PhotoViewer from '@/components/gallery/PhotoViewer';
import AlsoLinks from '@/components/page/AlsoLinks';
import ClosingCta from '@/components/page/ClosingCta';
import PageIntro from '@/components/page/PageIntro';
import PhotoPreviewsProvider from '@/components/page/PhotoPreviewsProvider';
import Prose from '@/components/page/Prose';
import ProjectCard from '@/components/ProjectCard';
import ProjectCover from '@/components/projects/ProjectCover';
import JsonLd from '@/components/seo/JsonLd';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import {
  Container,
  distance,
  media,
  Page,
  Reveal,
  Split,
  Stack,
  Text,
  TextLink,
  visuallyHidden,
} from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import { localizedPath } from '@/i18n/routing';
import Texts from '@/i18n/Texts';
import { contactsAbout } from '@/lib/contactTopic';
import { getProjectBySlug, getProjects, getTestimonials } from '@/lib/contentfulData';
import { getPhotoPreviews } from '@/lib/photoPreviews';
import {
  formatProjectDate,
  getNextProject,
  getProjectServices,
  getTestimonialsForProject,
} from '@/lib/projects';
import { contentfulOgImage, pageMetadata } from '@/lib/site';
import { breadcrumbSchema, projectSchema } from '@/lib/structuredData';
import { getAssetDescription, getAssetImageData, getResolvedAssets } from '@/utils/contentfulAsset';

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
    image: cover ? { ...contentfulOgImage(cover.src), alt: getAssetDescription(coverImage) ?? title } : undefined,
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
  const services = getProjectServices(project).map(({ sys, fields }) => ({
    id: sys.id,
    label: fields.title,
    href: `/services/${fields.slug}`,
  }));
  const [testimonial] = getTestimonialsForProject(project.sys.id, testimonials);
  const next = getNextProject(project, projects);
  const previews = await getPhotoPreviews(
    projectImages.flatMap((image) => getAssetImageData(image)?.src ?? [])
  );
  const projectDate = formatProjectDate(date, 'month', locale);
  const path = `/projects/${slug}`;

  const facts = [category && localizeCategory(tCategory, category), projectDate].filter(Boolean).join('\u00a0· ');

  return (
    <Texts of={['projects']}>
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
        <PhotoViewer cover={getResolvedAssets([coverImage])[0]} images={projectImages} label={title}>
          <Page>
            <Opening>
              <Container>
                <Stack gap='next'>
                  <div>
                    <TextLink href='/projects' arrow='back'>
                      {common('allProjects')}
                    </TextLink>
                  </div>
                  <PageIntro title={title} lead={excerpt} />
                </Stack>
              </Container>
              <ProjectCover morphName={`project-${slug}`} />
            </Opening>

            <Container>
              <Story ratio={[0.8, 2.2]}>
                {facts && <Text tone='muted'>{facts}</Text>}
                <Reveal>
                  <Stack gap='apart'>
                    <Prose document={content as Document} />
                    <AlsoLinks label={t('servicesHere')} links={services} />
                  </Stack>
                </Reveal>
              </Story>
            </Container>

            {projectImages.length > 0 && (
              <Container as='section'>
                <HiddenHeading>{t('gallery')}</HiddenHeading>
                <PhotoPreviewsProvider previews={previews}>
                  <Gallery />
                </PhotoPreviewsProvider>
              </Container>
            )}

            {testimonial && (
              <Container as='section'>
                <HiddenHeading>{t('testimonial')}</HiddenHeading>
                <Reveal>
                  <TestimonialQuote
                    quote={t('quoted', { quote: testimonial.fields.quote })}
                    author={testimonial.fields.author}
                    context={testimonial.fields.context}
                  />
                </Reveal>
              </Container>
            )}

            {next && (
              <Container as='section'>
                <Stack gap='apart'>
                  <Text variant='title'>{t('next')}</Text>
                  <Stack gap='next'>
                    <ProjectCard project={next} size='xl' isClear />
                    <div>
                      <TextLink href='/projects'>{common('allProjects')}</TextLink>
                    </div>
                  </Stack>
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
        </PhotoViewer>
      </>
    </Texts>
  );
};

export default ProjectPage;

const Opening = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${distance.apart};
`;

/** What and when, in the margin of the text; above it on small screens. */
const Story = styled(Split)`
  ${media.down('lg')`
    gap: ${distance.next};
  `}
`;

const HiddenHeading = styled.h2`
  ${visuallyHidden}
`;
