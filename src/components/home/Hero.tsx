'use client';

import { useTranslations } from 'next-intl';
import styled, { keyframes } from 'styled-components';

import Landscape from '@/components/landscape/Landscape';
import {
  ButtonLink,
  color,
  Container,
  Inline,
  layout,
  media,
  motion,
  space,
  Text,
  TextLink,
  z,
} from '@/design-system';



/** Opening screen: the headline in the morning sky above a meadow that grows in. */
const Hero = () => {
  const t = useTranslations('home');
  const nav = useTranslations('nav');
  const common = useTranslations('common');

  return (
    <Section>
      <Landscape />
      <Content>
        <Text variant='eyebrow'>{t('heroEyebrow')}</Text>
        <Title variant='display' measure>
          {t('heroTitle')}
        </Title>
        <Lead variant='lead' tone='primary'>
          {t('heroLead')}
        </Lead>
        <Actions gap={7}>
          <ButtonLink href='/projects'>{common('viewProjects')}</ButtonLink>
          <TextLink href='/services'>{nav('services')}</TextLink>
        </Actions>
      </Content>
    </Section>
  );
};

export default Hero;

/** Starts faint, not invisible: the headline is readable (and counted as painted) from the first frame. */
const appear = keyframes`
  from { opacity: 0.3; translate: 0 0.75rem; }
`;

/** Sits under the sticky header, so it starts one header height higher. */
const Section = styled.section`
  position: relative;
  min-height: 100svh;
  margin-top: calc(${layout.navHeight} * -1);
  padding-top: calc(${layout.navHeight} + clamp(${space[8]}, 9svh, ${space[24]}));
  /* The low part of the meadow stays clear of the text, however long the headline is. */
  padding-bottom: ${layout.heroMeadow};
  background: ${color.bg.canvas};

  ${media.down('md')`
    padding-top: calc(${layout.navHeight} + ${space[8]});
    padding-bottom: ${layout.heroMeadowPhone};
  `}
`;

const Content = styled(Container)`
  position: relative;
  z-index: ${z.raised};

  > * {
    animation: ${appear} 1100ms ${motion.easing.out} backwards;
  }

  > :nth-child(2) {
    animation-delay: 80ms;
  }

  > :nth-child(3) {
    animation-delay: 220ms;
  }

  > :nth-child(4) {
    animation-delay: 340ms;
  }
`;

const Title = styled(Text)`
  margin-top: ${space[5]};
`;

const Lead = styled(Text)`
  max-width: 34rem;
  margin-top: ${space[6]};
`;

const Actions = styled(Inline)`
  margin-top: ${space[8]};
`;
