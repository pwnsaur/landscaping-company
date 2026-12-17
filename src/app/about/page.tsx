import type { Metadata } from 'next';
import Image from 'next/image';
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

export const metadata: Metadata = pageMetadata({
  title: 'Par mums',
  description:
    'Par Brasika ainavu komandu — strādājam ar konkrētu plānu, tīru izpildi un ilgtspējīgu rezultātu.',
  path: '/about',
});

const PILLARS = [
  {
    label: 'Ko mēs darām',
    text: 'No pirmās idejas līdz realizācijai: teritorijas plānošana, apstādījumi, segumi, mazā arhitektūra un pabeigts kopskats bez liekas sarežģītības.',
  },
  {
    label: 'Kā mēs strādājam',
    text: 'Sākam ar vietas novērtējumu, tad veidojam skaidru darbu secību un budžetam atbilstošu risinājumu. Katrs solis tiek saskaņots ar klientu pirms nākamā etapa.',
  },
];

const VALUES = [
  {
    name: 'Praktiskums',
    text: 'Dizains nav tikai skats. Katrs lēmums tiek pieņemts pēc reālās lietošanas un uzturēšanas vajadzībām.',
  },
  {
    name: 'Kvalitāte',
    text: 'Izvēlamies materiālus un tehniskos risinājumus, kas strādā ilgtermiņā, nevis tikai pirmajā sezonā.',
  },
  {
    name: 'Skaidra sadarbība',
    text: 'Klients vienmēr zina, kas tiek darīts, kādā secībā un kāds ir sagaidāmais rezultāts katrā etapā.',
  },
];

export const revalidate = 900;

const AboutPage = async () => {
  const { aboutImage } = await getSiteSettings();

  return (
    <Page>
      <Container>
        <Split ratio={[0.9, 1.1]} align='center'>
          <HeroMedia ratio='4 / 5'>
            {aboutImage && (
              <Image
                src={aboutImage.src}
                alt='Brasika komanda darbā'
                fill
                preload
                quality={IMAGE_PRESETS.aboutHero.quality}
                sizes={IMAGE_PRESETS.aboutHero.sizes}
              />
            )}
          </HeroMedia>

          <Stack gap={6} align='start'>
            <Text variant='eyebrow'>Par mums</Text>
            <Text variant='headline'>Ainavu komanda ar konkrētu, uzturamu rezultātu</Text>
            <Text variant='lead' measure>
              Mēs plānojam, ierīkojam un attīstām teritorijas tā, lai vide būtu
              estētiski skaidra, ikdienā ērta un viegli uzturama ilgtermiņā.
            </Text>
            <Inline gap={7}>
              <ButtonLink href='/contacts' variant='primary'>
                Sazināties
              </ButtonLink>
              <TextLink href='/projects'>Skatīt projektus</TextLink>
            </Inline>
          </Stack>
        </Split>
      </Container>

      <Container>
        <Reveal>
          <Pillars stackBelow='md' gap={0}>
            {PILLARS.map((pillar) => (
              <Pillar key={pillar.label} gap={4}>
                <Text variant='eyebrow'>{pillar.label}</Text>
                <Text variant='subheading' as='p'>
                  {pillar.text}
                </Text>
              </Pillar>
            ))}
          </Pillars>
        </Reveal>
      </Container>

      <Container>
        <Stack gap='sectionHead'>
          <Reveal>
            <Text variant='heading'>Principi, pie kuriem turamies</Text>
          </Reveal>
          <Grid min='18rem' gap={12}>
            {VALUES.map((value) => (
              <Reveal key={value.name}>
                <Stack gap={4}>
                  <Rule />
                  <Text variant='subheading'>{value.name}</Text>
                  <Text tone='muted'>{value.text}</Text>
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
