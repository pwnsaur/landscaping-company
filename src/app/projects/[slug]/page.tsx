import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import ImageContainer from '@/components/ImageContainer';
import DetailPageTemplate from '@/components/page/DetailPageTemplate';
import type { Fact } from '@/components/page/FactList';
import ProjectCard from '@/components/ProjectCard';
import BeforeAfter from '@/components/projects/BeforeAfter';
import JsonLd from '@/components/seo/JsonLd';
import TestimonialQuote from '@/components/testimonials/TestimonialQuote';
import { Grid, Inline, TextLink } from '@/design-system';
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
  const project = await getProjectBySlug(slug);

  if (!project) {
    return { title: 'Projekts nav atrasts' };
  }

  const { title, excerpt, coverImage } = project.fields;
  const cover = getAssetImageData(coverImage);

  return pageMetadata({
    title,
    description: excerpt || `${title} — Brasika realizēts ainavu projekts.`,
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
  const [project, projects, testimonials] = await Promise.all([
    getProjectBySlug(slug),
    getProjects(),
    getTestimonials(),
  ]);

  if (!project) {
    notFound();
  }

  const { content, coverImage, title, images, excerpt, date, category, beforeImage, afterImage } =
    project.fields;
  const contentDocument = content as Document;
  const coverImageData = getAssetImageData(coverImage);
  const projectImages = getResolvedAssets(images);
  const before = getAssetImageData(beforeImage);
  const after = getAssetImageData(afterImage);
  const services = getProjectServices(project);
  const [testimonial] = getTestimonialsForProject(project.sys.id, testimonials);
  const related = getRelatedProjects(project, projects);
  const projectDate = formatProjectDate(date);

  const facts: Fact[] = [];

  if (category) {
    facts.push({
      label: 'Kategorija',
      value: (
        <TextLink href={`/projects?kategorija=${categorySlug(category)}`} arrow='none'>
          {category}
        </TextLink>
      ),
    });
  }

  if (services.length > 0) {
    facts.push({
      label: 'Pakalpojumi',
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

  if (before && after) {
    sections.push({
      title: 'Pirms un pēc',
      content: (
        <BeforeAfter
          before={{ src: before.src, alt: `${title} — pirms darbiem` }}
          after={{ src: after.src, alt: `${title} — pēc darbiem` }}
        />
      ),
    });
  }

  if (projectImages.length > 0) {
    sections.push({
      title: 'Galerija',
      content: <ImageContainer images={projectImages} />,
    });
  }

  if (testimonial) {
    sections.push({
      title: 'Klienta vārdiem',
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
      title: related.sameCategory ? 'Līdzīgi projekti' : 'Citi projekti',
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
            path: `/projects/${slug}`,
            image: coverImageData?.src,
            date,
          }),
          breadcrumbSchema([
            { name: 'Sākums', path: '/' },
            { name: 'Projekti', path: '/projects' },
            { name: title, path: `/projects/${slug}` },
          ]),
        ]}
      />
      <DetailPageTemplate
        backHref='/projects'
        backLabel='Visi projekti'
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
