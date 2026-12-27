import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import styled from 'styled-components';

import Daybreak from '@/components/landscape/Daybreak';
import Band from '@/components/page/Band';
import ClosingCta from '@/components/page/ClosingCta';
import PageIntro from '@/components/page/PageIntro';
import Words from '@/components/page/Words';
import Planting from '@/components/planting/Planting';
import Seasons from '@/components/seasons/Seasons';
import { Container, media, Page, Stack, Text } from '@/design-system';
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
  const t = await getTranslations('about');

  return (
    <Page>
      <Container>
        <PageIntro eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />
      </Container>

      {/* One picture: the plants in front root in the dark section, and a new morning comes up below it. */}
      <section>
        <Planting />
        <Band>
          <Container>
            <Stack gap='apart'>
              {PILLARS.map((pillar, index) => (
                <Pillar key={pillar.label} gap='close' $isAcross={index > 0}>
                  <Text variant='eyebrow' as='h2'>
                    {t(pillar.label)}
                  </Text>
                  <Text variant='voice' measure>
                    <Words effect='light'>{t(pillar.text)}</Words>
                  </Text>
                </Pillar>
              ))}
            </Stack>
          </Container>
        </Band>
        <Daybreak />
      </section>

      <Container>
        <Seasons />
      </Container>

      <ClosingCta
        title={t('ctaTitle')}
        text={t('ctaText')}
        href='/contacts'
      />
    </Page>
  );
};

export default AboutPage;

/** Said one after the other: the second begins across from where the first ends. A phone has no room for that. */
const Pillar = styled(Stack)<{ $isAcross: boolean }>`
  ${({ $isAcross }) => $isAcross && media.up('sm')`align-self: flex-end;`}
`;
