import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Meadow from '@/components/meadow/Meadow';
import Band from '@/components/page/Band';
import ClosingCta from '@/components/page/ClosingCta';
import PageIntro from '@/components/page/PageIntro';
import Photo from '@/components/page/Photo';
import Words from '@/components/page/Words';
import Seasons from '@/components/seasons/Seasons';
import {
  color,
  Container,
  media,
  Page,
  Split,
  Stack,
  Text,
  z,
} from '@/design-system';
import { getSiteSettings } from '@/lib/contentfulData';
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
          <PhotoScene>
            <Photo src={aboutImage.src} alt={t('imageAlt')} preset='cover' preload />
            <Plants scene='photo' />
          </PhotoScene>
        )}
        <Band crestTop={!aboutImage}>
          <Container>
            <Split gap={16}>
              {PILLARS.map((pillar) => (
                <Stack key={pillar.label} gap={5}>
                  <Text variant='eyebrow' as='h2'>
                    {t(pillar.label)}
                  </Text>
                  <Text variant='heading' as='p'>
                    <Words effect='light'>{t(pillar.text)}</Words>
                  </Text>
                </Stack>
              ))}
            </Split>
          </Container>
        </Band>
      </Scene>

      <Container>
        <Seasons />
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

const PhotoScene = styled.div`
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
