import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import DetailPageTemplate from '@/components/page/DetailPageTemplate';
import JsonLd from '@/components/seo/JsonLd';
import ServiceCard from '@/components/ServiceCard';
import { Grid } from '@/design-system';
import { getServiceBySlug, getServices } from '@/lib/contentfulData';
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
  const service = await getServiceBySlug(slug);

  if (!service) {
    return { title: 'Pakalpojums nav atrasts' };
  }

  const { title, excerpt, coverImage } = service.fields;
  const cover = getAssetImageData(coverImage);

  return pageMetadata({
    title,
    description: excerpt || `${title} — Brasika ainavu pakalpojums.`,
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
  const [service, services] = await Promise.all([
    getServiceBySlug(slug),
    getServices(),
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

  const sections =
    relatedServices.length > 0
      ? [
          {
            title: 'Citi pakalpojumi',
            content: (
              <Grid>
                {relatedServices.map((relatedService) => (
                  <ServiceCard
                    key={relatedService.sys.id}
                    service={relatedService}
                    priority={false}
                  />
                ))}
              </Grid>
            ),
          },
        ]
      : [];

  return (
    <>
      <JsonLd
        data={[
          serviceSchema({
            name: title,
            description: excerpt,
            path: `/services/${slug}`,
            image: coverImageData?.src,
          }),
          breadcrumbSchema([
            { name: 'Sākums', path: '/' },
            { name: 'Pakalpojumi', path: '/services' },
            { name: title, path: `/services/${slug}` },
          ]),
        ]}
      />
      <DetailPageTemplate
        backHref='/services'
        backLabel='Visi pakalpojumi'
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
