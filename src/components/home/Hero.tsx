'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import styled from 'styled-components';

import Landscape from '@/components/landscape/Landscape';
import {
  arrive,
  ButtonLink,
  color,
  Container,
  distance,
  Inline,
  layout,
  media,
  space,
  Text,
  TextLink,
  z,
} from '@/design-system';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';

/** Opening screen: the headline in the morning sky above a meadow that grows in. */
const Hero = () => {
  const t = useTranslations('home');
  const nav = useTranslations('nav');
  const common = useTranslations('common');
  /** Put back by the Back button: the scene stands as it was left. */
  const [isSettled] = useState(isReturningVisit);

  return (
    <Section>
      <Landscape isSettled={isSettled} />
      <Content $isSettled={isSettled}>
        <Text variant='eyebrow'>{t('heroEyebrow')}</Text>
        <Title variant='display' measure>
          {t('heroTitle')}
        </Title>
        <Lead variant='lead' tone='primary'>
          {t('heroLead')}
        </Lead>
        <Actions gap='next'>
          <ButtonLink href='/projects'>{common('viewProjects')}</ButtonLink>
          <TextLink href='/services'>{nav('services')}</TextLink>
        </Actions>
      </Content>
    </Section>
  );
};

export default Hero;

/** Sits under the sticky header, so it starts one header height higher. */
const Section = styled.section`
  position: relative;
  min-height: 100svh;
  margin-top: calc(${layout.navHeight} * -1);
  padding-top: calc(${layout.navHeight} + clamp(${space[8]}, 7svh, ${space[24]}));
  /* The low part of the meadow stays clear of the text, however long the headline is. */
  padding-bottom: ${layout.heroMeadow};
  background: ${color.bg.canvas};

  ${media.down('md')`
    padding-top: calc(${layout.navHeight} + ${space[8]});
    padding-bottom: ${layout.heroMeadowPhone};
  `}
`;

const Content = styled(Container)<{ $isSettled: boolean }>`
  position: relative;
  z-index: ${z.raised};

  > * {
    ${({ $isSettled }) => !$isSettled && arrive}
  }

  > :nth-child(2) {
    animation-delay: 45ms;
  }

  > :nth-child(3) {
    animation-delay: 160ms;
  }

  > :nth-child(4) {
    animation-delay: 240ms;
  }
`;

const Title = styled(Text)`
  margin-top: ${distance.close};
`;

const Lead = styled(Text)`
  max-width: 34rem;
  margin-top: ${distance.next};
`;

const Actions = styled(Inline)`
  margin-top: ${distance.next};
`;
