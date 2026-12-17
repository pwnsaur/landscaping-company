import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import ImageContainer from '@/components/ImageContainer';
import DetailPageTemplate from '@/components/page/DetailPageTemplate';
import ProjectCard from '@/components/ProjectCard';
import JsonLd from '@/components/seo/JsonLd';
import { Grid } from '@/design-system';
import { getProjectBySlug, getProjects } from '@/lib/contentfulData';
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
  const [project, projects] = await Promise.all([
    getProjectBySlug(slug),
    getProjects(),
  ]);

  if (!project) {
    notFound();
  }

  const { content, coverImage, title, images, excerpt, date } = project.fields;
  const contentDocument = content as Document;
  const coverImageData = getAssetImageData(coverImage);
  const projectImages = getResolvedAssets(images);
  const relatedProjects = projects
    .filter((item) => item.fields.slug !== slug)
    .slice(0, 3);
  const projectDate = date ? new Date(date).toLocaleDateString('lv-LV', { year: 'numeric', month: 'long' }) : null;

  const sections: { title: string; content: ReactNode }[] = [];

  if (projectImages.length > 0) {
    sections.push({
      title: 'Galerija',
      content: <ImageContainer images={projectImages} />,
    });
  }

  if (relatedProjects.length > 0) {
    sections.push({
      title: 'Citi projekti',
      content: (
        <Grid>
          {relatedProjects.map((relatedProject) => (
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
        sections={sections}
      />
    </>
  );
};

export default ProjectPage;
