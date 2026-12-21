import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import ImageContainer from '@/components/ImageContainer';
import DetailPageTemplate from '@/components/page/DetailPageTemplate';
import type { Fact } from '@/components/page/FactList';
import ProjectCard from '@/components/ProjectCard';
import JsonLd from '@/components/seo/JsonLd';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import { Grid, Inline, TextLink } from '@/design-system';
import { localizeCategory } from '@/i18n/categories';
import { localizedPath } from '@/i18n/routing';
import { getProjectBySlug, getProjects, getTestimonials } from '@/lib/contentfulData';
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
  const contentDocument = content as Document;
  const coverImageData = getAssetImageData(coverImage);
  const projectImages = getResolvedAssets(images);
  const services = getProjectServices(project);
  const [testimonial] = getTestimonialsForProject(project.sys.id, testimonials);
  const related = getRelatedProjects(project, projects);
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

  if (services.length > 0) {
    facts.push({
      label: t('services'),
      value: (
        <Inline gap={4}>
          {services.map((service) => (
            <TextLink key={service.sys.id} href={`/services/${service.fields.slug}`} arrow='none'>
              {service.fields.title}
            </TextLink>
          ))}
        </Inline>
      ),
    });
  }

  const sections: { title: string; content: ReactNode }[] = [];

  if (projectImages.length > 0) {
    sections.push({
      title: t('gallery'),
      content: <ImageContainer images={projectImages} label={title} />,
    });
  }

  if (testimonial) {
    sections.push({
      title: t('testimonial'),
      content: (
        <TestimonialQuote
          size='lg'
          quote={testimonial.fields.quote}
          author={testimonial.fields.author}
          context={testimonial.fields.context}
        />
      ),
    });
  }

  if (related.projects.length > 0) {
    sections.push({
      title: related.sameCategory ? t('similar') : t('other'),
      content: (
        <Grid>
          {related.projects.map((relatedProject) => (
            <ProjectCard
              key={relatedProject.sys.id}
              project={relatedProject}
              priority={false}
            />
          ))}
        </Grid>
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
      <DetailPageTemplate
        backHref='/projects'
        backLabel={common('allProjects')}
        bodyLabel={common('description')}
        title={title}
        lead={excerpt}
        meta={projectDate || undefined}
        coverImage={
          coverImageData
            ? {
                src: coverImageData.src,
                alt: title,
              }
            : undefined
        }
        body={documentToReactComponents(contentDocument)}
        facts={facts}
        sections={sections}
      />
    </>
  );
};

export default ProjectPage;
