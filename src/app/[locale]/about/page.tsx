import type { Metadata } from 'next';
import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Meadow from '@/components/meadow/Meadow';
import Band from '@/components/page/Band';
import ClosingCta from '@/components/page/ClosingCta';
import PageIntro from '@/components/page/PageIntro';
import {
  color,
  Container,
  layout,
  media,
  Page,
  Reveal,
  space,
  Split,
  Stack,
  Text,
  z,
} from '@/design-system';
import { getSiteSettings } from '@/lib/contentfulData';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { pageMetadata } from '@/lib/site';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('about');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/about',
  });
};

const PILLARS = [
  { label: 'whatTitle', text: 'whatText' },
  { label: 'howTitle', text: 'howText' },
] as const;

const VALUES = [
  { name: 'practicalName', text: 'practicalText' },
  { name: 'qualityName', text: 'qualityText' },
  { name: 'clarityName', text: 'clarityText' },
] as const;

export const revalidate = 900;

const AboutPage = async () => {
  const locale = await getLocale();
  const [{ aboutImage }, t, common] = await Promise.all([
    getSiteSettings(locale),
    getTranslations('about'),
    getTranslations('common'),
  ]);

  return (
    <Page>
      <Container>
        <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
      </Container>

      <Scene>
        {aboutImage && (
          <Photo>
            <Image
              src={aboutImage.src}
              alt={t('imageAlt')}
              fill
              preload
              quality={IMAGE_PRESETS.cover.quality}
              sizes={IMAGE_PRESETS.cover.sizes}
            />
            <Plants scene='photo' />
          </Photo>
        )}
        <Band crestTop={!aboutImage}>
          <Container>
            <Split gap={16}>
              {PILLARS.map((pillar) => (
                <Reveal key={pillar.label}>
                  <Stack gap={5}>
                    <Text variant='eyebrow' as='h2'>
                      {t(pillar.label)}
                    </Text>
                    <Text variant='heading' as='p'>
                      {t(pillar.text)}
                    </Text>
                  </Stack>
                </Reveal>
              ))}
            </Split>
          </Container>
        </Band>
      </Scene>

      <Container as='section'>
        <Split ratio={[0.8, 1.2]}>
          <Heading variant='title' measure>
            {t('valuesTitle')}
          </Heading>
          <Values>
            {VALUES.map((value) => (
              <Reveal as='li' key={value.name}>
                <Value gap={3}>
                  <Text variant='heading' as='h3'>
                    {t(value.name)}
                  </Text>
                  <Text variant='lead' measure>
                    {t(value.text)}
                  </Text>
                </Value>
              </Reveal>
            ))}
          </Values>
        </Split>
      </Container>

      <ClosingCta
        title={t('ctaTitle')}
        text={t('ctaText')}
        href='/contacts'
        label={common('contactUs')}
      />
    </Page>
  );
};

export default AboutPage;

/** The photo and the dark section are one picture: the plants in front root in the section below. */
const Scene = styled.section`
  width: 100%;
`;

const Photo = styled.div`
  position: relative;
  height: min(54vw, 78svh);
  background: ${color.bg.sunken};

  img {
    object-fit: cover;
  }

  /* Low evening haze, so the plants in front stand out from the photo. */
  &::after {
    content: '';
    position: absolute;
    inset: 45% 0 0;
    background: linear-gradient(
      to top,
      color-mix(in srgb, ${color.scene.duskSky} 62%, transparent),
      transparent
    );
  }

  ${media.down('md')`
    height: 62svh;
  `}
`;

const Plants = styled(Meadow)`
  position: absolute;
  z-index: ${z.raised};
  bottom: -1px;
  left: 0;
  height: clamp(9rem, 24vw, 19rem);
`;

const Heading = styled(Text)`
  ${media.up('lg')`
    position: sticky;
    top: calc(${layout.navHeight} + ${space[8]});
  `}
`;

const Values = styled.ul`
  border-top: 1px solid ${color.border.subtle};
`;

const Value = styled(Stack)`
  padding: ${space[8]} 0;
  border-bottom: 1px solid ${color.border.subtle};
`;
