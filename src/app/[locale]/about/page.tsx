import type { Metadata } from 'next';
import Image from 'next/image';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import {
  ButtonLink,
  color,
  Container,
  Grid,
  Inline,
  media,
  MediaFrame,
  Page,
  Reveal,
  Rule,
  space,
  Split,
  Stack,
  Text,
  TextLink,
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
        <Split ratio={[0.9, 1.1]} align='center'>
          <HeroMedia ratio='4 / 5'>
            {aboutImage && (
              <Image
                src={aboutImage.src}
                alt={t('imageAlt')}
                fill
                preload
                quality={IMAGE_PRESETS.aboutHero.quality}
                sizes={IMAGE_PRESETS.aboutHero.sizes}
              />
            )}
          </HeroMedia>

          <Stack gap={6} align='start'>
            <Text variant='eyebrow'>{t('eyebrow')}</Text>
            <Text variant='headline'>{t('title')}</Text>
            <Text variant='lead' measure>
              {t('lead')}
            </Text>
            <Inline gap={7}>
              <ButtonLink href='/contacts' variant='primary'>
                {common('contactUs')}
              </ButtonLink>
              <TextLink href='/projects'>{common('viewProjects')}</TextLink>
            </Inline>
          </Stack>
        </Split>
      </Container>

      <Container>
        <Reveal>
          <Pillars stackBelow='md' gap={0}>
            {PILLARS.map((pillar) => (
              <Pillar key={pillar.label} gap={4}>
                <Text variant='eyebrow'>{t(pillar.label)}</Text>
                <Text variant='subheading' as='p'>
                  {t(pillar.text)}
                </Text>
              </Pillar>
            ))}
          </Pillars>
        </Reveal>
      </Container>

      <Container>
        <Stack gap='sectionHead'>
          <Reveal>
            <Text variant='heading'>{t('valuesTitle')}</Text>
          </Reveal>
          <Grid min='18rem' gap={12}>
            {VALUES.map((value) => (
              <Reveal key={value.name}>
                <Stack gap={4}>
                  <Rule />
                  <Text variant='subheading'>{t(value.name)}</Text>
                  <Text tone='muted'>{t(value.text)}</Text>
                </Stack>
              </Reveal>
            ))}
          </Grid>
        </Stack>
      </Container>
    </Page>
  );
};

export default AboutPage;

const HeroMedia = styled(MediaFrame)`
  ${media.down('lg')`
    aspect-ratio: 4 / 3;
  `}
`;

const Pillars = styled(Split)`
  border-top: 1px solid ${color.border.subtle};
`;

const Pillar = styled(Stack)`
  padding: ${space[10]} ${space[12]} 0 0;

  & + & {
    padding: ${space[10]} 0 0 ${space[12]};
    border-left: 1px solid ${color.border.subtle};
  }

  ${media.down('md')`
    padding: ${space[8]} 0 0;

    & + & {
      padding: ${space[8]} 0 0;
      border-left: none;
    }
  `}
`;
