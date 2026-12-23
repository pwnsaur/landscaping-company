import type { Document } from '@contentful/rich-text-types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Arrival from '@/components/page/Arrival';
import ClosingCta from '@/components/page/ClosingCta';
import LinkList from '@/components/page/LinkList';
import Photo from '@/components/page/Photo';
import PhotoMorph from '@/components/page/PhotoMorph';
import Prose from '@/components/page/Prose';
import Words from '@/components/page/Words';
import ProjectMosaic from '@/components/projects/ProjectMosaic';
import JsonLd from '@/components/seo/JsonLd';
import {
  ButtonLink,
  Container,
  Inline,
  layout,
  media,
  MediaFrame,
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

const PROJECT_COUNT = 3;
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
  const otherServices = services
    .filter((item) => item.fields.slug !== slug)
    .map(({ sys, fields }) => ({ id: sys.id, label: fields.title, href: `/services/${fields.slug}` }));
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
          <Opening as='header' ratio={[1.1, 0.9]} align='stretch'>
            <Intro>
              <TextLink href='/services' arrow='back'>
                {common('allServices')}
              </TextLink>
              <Stack gap={6} align='start'>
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
                <Arrival turn={4}>
                  <ButtonLink href={contactsAbout(slug)} variant='invite' data-invite>{common('contactUs')}</ButtonLink>
                </Arrival>
              </Stack>
            </Intro>
            {coverImageData && (
              <PhotoMorph name={`service-${slug}`}>
                <Portrait ratio='4 / 5'>
                  <Photo src={coverImageData.src} alt={title} preset='portrait' preload />
                </Portrait>
              </PhotoMorph>
            )}
          </Opening>
        </Container>

        <Container>
          <Body>
            <Reveal>
              <Prose document={description as Document} />
            </Reveal>
            {otherServices.length > 0 && (
              <Others as='nav' aria-labelledby='other-services' gap={4}>
                <Text variant='eyebrow' tone='subtle' as='h2' id='other-services'>
                  {t('other')}
                </Text>
                <LinkList links={otherServices} />
              </Others>
            )}
          </Body>
        </Container>

        {serviceProjects.length > 0 && (
          <Container as='section'>
            <Stack gap={10}>
              <Inline justify='between' align='baseline' gap={6}>
                <Text variant='title'>{t('completedWork')}</Text>
                <TextLink href='/projects'>{common('allProjects')}</TextLink>
              </Inline>
              <ProjectMosaic projects={serviceProjects.slice(0, PROJECT_COUNT)} />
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

/** Back link at the top, the title at the foot of the photo. */
const Intro = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${space[8]};
`;

const Opening = styled(Split)`
  ${media.up('lg')`
    ${Intro} {
      padding-bottom: ${space[10]};
    }
  `}
`;

const Lead = styled(Text)`
  max-width: 44ch;
`;

/** Starts below the branch over this side of the page. */
const Portrait = styled(MediaFrame)`
  ${media.up('lg')`
    margin-top: ${space[14]};
    max-height: calc(100svh - ${layout.navHeight} - ${space[24]} - ${space[14]});
    min-height: 28rem;
  `}

  ${media.down('lg')`
    aspect-ratio: 4 / 3;
  `}
`;

/** Description with the other services beside it; below it on smaller screens. */
const Body = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: ${space[16]};
  align-items: start;

  ${media.down('lg')`
    grid-template-columns: minmax(0, 1fr);
  `}
`;

const Others = styled(Stack)`
  ${media.up('lg')`
    position: sticky;
    top: calc(${layout.navHeight} + ${space[8]});
  `}
`;
