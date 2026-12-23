import type { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import CraftDrawing from '@/components/craft/CraftDrawing';
import { craftFor } from '@/components/craft/crafts';
import Arrival from '@/components/page/Arrival';
import ClosingCta from '@/components/page/ClosingCta';
import Prose from '@/components/page/Prose';
import Words from '@/components/page/Words';
import ProjectMosaic from '@/components/projects/ProjectMosaic';
import JsonLd from '@/components/seo/JsonLd';
import OtherServices from '@/components/services/OtherServices';
import {
  Container,
  distance,
  Inline,
  media,
  Page,
  Reveal,
  space,
  Split,
  Stack,
  Text,
  TextLink,
} from '@/design-system';
import { localizedPath } from '@/i18n/routing';
import { contactsAbout } from '@/lib/contactTopic';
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

const PROJECT_COUNT = 2;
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
  const coverImageData = getAssetImageData(coverImage);
  // In the order of the services page, beginning with the one after this.
  const position = services.findIndex((item) => item.fields.slug === slug);
  const otherServices = [...services.slice(position + 1), ...services.slice(0, Math.max(position, 0))].map(
    ({ fields }) => ({
      slug: fields.slug,
      title: fields.title,
      imageSrc: getAssetImageData(fields.coverImage)?.src,
    })
  );
  const serviceProjects = getProjectsForService(service.sys.id, projects);
  const path = `/services/${slug}`;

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
      <Page>
        <Container>
          <Opening as='header' align='center' gap='apart'>
            <Intro>
              <TextLink href='/services' arrow='back'>
                {common('allServices')}
              </TextLink>
              <Stack gap='next' align='start'>
                <Text variant='headline'>
                  <Words effect='arrive'>{title}</Words>
                </Text>
                {excerpt && (
                  <Arrival turn={3}>
                    <Lead variant='lead' measure>
                      {excerpt}
                    </Lead>
                  </Arrival>
                )}
              </Stack>
            </Intro>
            <Drawing>
              <CraftDrawing craft={craftFor(slug)} />
            </Drawing>
          </Opening>
        </Container>

        <Container>
          <Reveal>
            <Prose document={description as Document} isSplit />
          </Reveal>
        </Container>

        {serviceProjects.length > 0 && (
          <Container as='section'>
            <Stack gap='apart'>
              <Inline justify='between' align='baseline' gap='close'>
                <Text variant='title'>{t('completedWork')}</Text>
                <TextLink href='/projects'>{common('allProjects')}</TextLink>
              </Inline>
              <ProjectMosaic projects={serviceProjects.slice(0, PROJECT_COUNT)} />
            </Stack>
          </Container>
        )}

        {otherServices.length > 0 && (
          <Container as='section'>
            <Stack gap='apart'>
              <Text variant='title'>{t('other')}</Text>
              <Stack gap='next'>
                <OtherServices services={otherServices} />
                <div>
                  <TextLink href='/services'>{common('allServices')}</TextLink>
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
    </>
  );
};

export default ServicePage;

/** Back link at the top, the words beside the drawing. */
const Intro = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${distance.next};

  ${media.up('lg')`
    gap: ${distance.apart};
  `}
`;

const Opening = styled(Split)`
  ${media.down('lg')`
    gap: ${distance.next};
  `}
`;

const Lead = styled(Text)`
  max-width: 44ch;
`;

/** Under the branch that hangs over this side of the page. */
const Drawing = styled.div`
  ${media.up('lg')`
    margin-top: ${space[14]};
  `}

  ${media.down('lg')`
    width: 100%;
    max-width: 34rem;
    margin-inline: auto;
  `}
`;
