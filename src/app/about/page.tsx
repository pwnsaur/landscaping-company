import type { Metadata } from 'next';
import Image from 'next/image';
import styled from 'styled-components';

import cato from '@/assets/cato.jpg';
import { ActionLink, TextLink } from '@/components/ui/actions/primitives';
import { ContentContainer, PageShell } from '@/components/ui/layout/primitives';
import Reveal from '@/components/ui/motion/Reveal';
import { MediaFrame } from '@/components/ui/surfaces/primitives';
import {
  BodyText,
  DisplayTitle,
  Eyebrow,
  FeatureTitle,
  LeadText,
  Rule,
  SectionTitle,
} from '@/components/ui/typography/primitives';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';

export const metadata: Metadata = {
  title: 'Par mums',
  description: 'Par Brasika ainavu komandu — strādājam ar konkrētu plānu, tīru izpildi un ilgtspējīgu rezultātu.',
};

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

const AboutPage = () => {
  return (
    <PageShell $surface='page'>
      <ContentContainer $size='wide'>
        <Hero>
          <HeroMedia>
            <StyledImage
              src={cato}
              alt='Brasika komanda darbā'
              fill
              preload
              quality={IMAGE_PRESETS.aboutHero.quality}
              sizes={IMAGE_PRESETS.aboutHero.sizes}
              placeholder='empty'
            />
          </HeroMedia>

          <HeroContent>
            <Eyebrow>Par mums</Eyebrow>
            <DisplayTitle>Ainavu komanda ar konkrētu, uzturamu rezultātu</DisplayTitle>
            <Lead>
              Mēs plānojam, ierīkojam un attīstām teritorijas tā, lai vide būtu
              estētiski skaidra, ikdienā ērta un viegli uzturama ilgtermiņā.
            </Lead>
            <Actions>
              <ActionLink href='/contacts' $variant='primary'>
                Sazināties
              </ActionLink>
              <TextLink href='/projects'>Skatīt projektus</TextLink>
            </Actions>
          </HeroContent>
        </Hero>
      </ContentContainer>

      <ContentContainer $size='wide'>
        <Reveal>
          <Pillars>
            <Pillar>
              <Eyebrow>Ko mēs darām</Eyebrow>
              <PillarText>
                No pirmās idejas līdz realizācijai: teritorijas plānošana,
                apstādījumi, segumi, mazā arhitektūra un pabeigts kopskats bez
                liekas sarežģītības.
              </PillarText>
            </Pillar>
            <Pillar>
              <Eyebrow>Kā mēs strādājam</Eyebrow>
              <PillarText>
                Sākam ar vietas novērtējumu, tad veidojam skaidru darbu secību
                un budžetam atbilstošu risinājumu. Katrs solis tiek saskaņots ar
                klientu pirms nākamā etapa.
              </PillarText>
            </Pillar>
          </Pillars>
        </Reveal>
      </ContentContainer>

      <ContentContainer $size='wide'>
        <Values>
          <Reveal>
            <SectionTitle>Principi, pie kuriem turamies</SectionTitle>
          </Reveal>
          <ValueGrid>
            {VALUES.map((value) => (
              <Reveal key={value.name}>
                <Value>
                  <Rule />
                  <FeatureTitle>{value.name}</FeatureTitle>
                  <BodyText>{value.text}</BodyText>
                </Value>
              </Reveal>
            ))}
          </ValueGrid>
        </Values>
      </ContentContainer>
    </PageShell>
  );
};

export default AboutPage;

const Hero = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 4.5rem;
  align-items: center;

  ${media.down('lg')`
    grid-template-columns: 1fr;
    gap: 2.25rem;
  `}
`;

const HeroMedia = styled(MediaFrame)`
  width: 100%;
  aspect-ratio: 4 / 5;

  ${media.down('lg')`
    aspect-ratio: 4 / 3;
  `}
`;

const HeroContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
`;

const Lead = styled(LeadText)`
  margin-top: 1.5rem;
  max-width: 46ch;
`;

const Actions = styled.div`
  margin-top: 2.25rem;
  display: flex;
  align-items: center;
  gap: 1.75rem;
  flex-wrap: wrap;
`;

const Pillars = styled.section`
  margin-top: 8rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid ${theme.semantic.border.subtle};

  ${media.down('md')`
    margin-top: 5rem;
    grid-template-columns: 1fr;
  `}
`;

const Pillar = styled.div`
  padding: 2.5rem 3rem 0 0;

  & + & {
    padding: 2.5rem 0 0 3rem;
    border-left: 1px solid ${theme.semantic.border.subtle};
  }

  ${media.down('md')`
    padding: 2rem 0 0;

    & + & {
      padding: 2rem 0 0;
      border-left: none;
    }
  `}
`;

const PillarText = styled.p`
  font-family: ${theme.fonts.display};
  font-size: clamp(1.25rem, 2vw, 1.6rem);
  line-height: 1.4;
  color: ${theme.colors.title};
`;

const Values = styled.section`
  margin-top: 8rem;

  ${media.down('md')`
    margin-top: 5rem;
  `}
`;

const ValueGrid = styled.div`
  margin-top: 2.5rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3rem;

  ${media.down('md')`
    grid-template-columns: 1fr;
    gap: 2.5rem;
  `}
`;

const Value = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.9rem;

  ${Rule} {
    margin-bottom: 0.6rem;
  }

  p {
    color: ${theme.semantic.text.muted};
  }
`;

const StyledImage = styled(Image)`
  object-fit: cover;
  object-position: center;
`;
