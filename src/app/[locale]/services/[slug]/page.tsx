import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import DetailPageTemplate from '@/components/page/DetailPageTemplate';
import ProjectCard from '@/components/ProjectCard';
import JsonLd from '@/components/seo/JsonLd';
import ServiceCard from '@/components/ServiceCard';
import { Grid, Stack, TextLink } from '@/design-system';
import { localizedPath } from '@/i18n/routing';
import { getProjects, getServiceBySlug, getServices } from '@/lib/contentfulData';
import { getProjectsForService } from '@/lib/projects';
import { getSchemaCopy } from '@/lib/schemaCopy';
import { contentfulOgImage, pageMetadata } from '@/lib/site';
import { breadcrumbSchema, serviceSchema } from '@/lib/structuredData';
import { getAssetImageData } from '@/utils/contentfulAsset';

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params;
  const locale = await getLocale();
  const [service, t] = await Promise.all([
    getServiceBySlug(slug, locale),
    getTranslations('services'),
  ]);

  if (!service) {
    return { title: t('notFound') };
  }

  const { title, excerpt, coverImage } = service.fields;
  const cover = getAssetImageData(coverImage);

  return pageMetadata({
    locale,
    title,
    description: excerpt || t('fallbackDescription', { title }),
    path: `/services/${slug}`,
    image: cover ? { ...contentfulOgImage(cover.src), alt: title } : undefined,
  });
};

export const revalidate = 900;
export const dynamicParams = true;

export const generateStaticParams = async () => {
  const services = await getServices();

  return services
    .map((service) => service.fields.slug)
    .filter((slug): slug is string => typeof slug === 'string' && slug.length > 0)
    .map((slug) => ({ slug }));
};

const ServicePage = async ({ params }: Props) => {
  const { slug } = await params;
  const locale = await getLocale();
  const [service, services, projects, t, nav, common, schemaCopy] = await Promise.all([
    getServiceBySlug(slug, locale),
    getServices(locale),
    getProjects(locale),
    getTranslations('services'),
    getTranslations('nav'),
    getTranslations('common'),
    getSchemaCopy(locale),
  ]);

  if (!service) {
    notFound();
  }

  const { coverImage, description, title, excerpt } = service.fields;
  const descriptionDocument = description as Document;
  const coverImageData = getAssetImageData(coverImage);
  const relatedServices = services
    .filter((item) => item.fields.slug !== slug)
    .slice(0, 3);
  const serviceProjects = getProjectsForService(service.sys.id, projects);
  const path = `/services/${slug}`;

  const sections: { title: string; content: ReactNode }[] = [];

  if (relatedServices.length > 0) {
    sections.push({
      title: t('other'),
      content: (
        <Grid>
          {relatedServices.map((relatedService) => (
            <ServiceCard key={relatedService.sys.id} service={relatedService} priority={false} />
          ))}
        </Grid>
      ),
    });
  }

  if (serviceProjects.length > 0) {
    sections.push({
      title: t('completedWork'),
      content: (
        <Stack gap={8}>
          <Grid>
            {serviceProjects.slice(0, 3).map((project) => (
              <ProjectCard key={project.sys.id} project={project} priority={false} />
            ))}
          </Grid>
          {serviceProjects.length > 3 && (
            <div>
              <TextLink href='/projects'>{common('allProjects')}</TextLink>
            </div>
          )}
        </Stack>
      ),
    });
  }

  return (
    <>
      <JsonLd
        data={[
          serviceSchema({
            name: title,
            description: excerpt,
            path: localizedPath(locale, path),
            image: coverImageData?.src,
            locale,
            copy: schemaCopy,
          }),
          breadcrumbSchema([
            { name: nav('home'), path: localizedPath(locale, '/') },
            { name: nav('services'), path: localizedPath(locale, '/services') },
            { name: title, path: localizedPath(locale, path) },
          ]),
        ]}
      />
      <DetailPageTemplate
        backHref='/services'
        backLabel={common('allServices')}
        bodyLabel={common('description')}
        title={title}
        lead={excerpt}
        coverImage={
          coverImageData
            ? {
                src: coverImageData.src,
                alt: title,
              }
            : undefined
        }
        body={documentToReactComponents(descriptionDocument)}
        sections={sections}
      />
    </>
  );
};

export default ServicePage;
