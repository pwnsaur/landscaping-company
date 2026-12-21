import { useTranslations } from 'next-intl';
import styled, { css, keyframes } from 'styled-components';

import { LEAF_PATH } from '@/components/brand/leaf';
import { color, Container, layout, media, Reveal, space, Split, Stack, Text, theme } from '@/design-system';

const STEPS = [
  { name: 'visitName', text: 'visitText' },
  { name: 'planName', text: 'planText' },
  { name: 'buildName', text: 'buildText' },
  { name: 'careName', text: 'careText' },
] as const;

/** How the work goes, as a shoot that grows from step to step while you scroll. */
const Process = () => {
  const t = useTranslations('home');

  return (
    <Section>
      <Container>
        <Stack gap={16}>
          <Reveal>
            <Split ratio={[1.15, 0.85]} align='end'>
              <Stack gap={4}>
                <Text variant='eyebrow'>{t('approachEyebrow')}</Text>
                <Text variant='title' as='h2'>
                  {t('approachTitle')}
                </Text>
              </Stack>
              <Text tone='muted'>{t('approachText')}</Text>
            </Split>
          </Reveal>

          <Steps>
            {STEPS.map(({ name, text }, index) => (
              <Step key={name} $order={index}>
                <Shoot viewBox='0 0 300 40' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
                  <path d='M0 20C50 4 100 4 150 20S250 36 300 20' pathLength={1} />
                </Shoot>
                <Bud viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
                  <path d={LEAF_PATH} />
                </Bud>
                <Copy gap={2}>
                  <Text variant='subheading'>{t(name)}</Text>
                  <Text tone='muted'>{t(text)}</Text>
                </Copy>
              </Step>
            ))}
          </Steps>
        </Stack>
      </Container>
    </Section>
  );
};

export default Process;

const growLine = keyframes`
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
`;

const growDown = keyframes`
  from { scale: 1 0; }
  to { scale: 1 1; }
`;

const openBud = keyframes`
  from { scale: 0; }
  to { scale: 1; }
`;

const Section = styled.section`
  ${theme.inverse}
  background: ${color.bg.canvas};
  padding: ${layout.section} 0 calc(${layout.section} + ${space[12]});
`;

/** Runs an animation over the part of the scroll that belongs to one step. */
const withScroll = (animation: ReturnType<typeof keyframes>, from: number, to: number) => css`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${animation} linear both;
      animation-timeline: --steps;
      animation-range: cover ${from}% cover ${to}%;
    }
  }
`;

const Steps = styled.ol`
  view-timeline: --steps block;
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  ${media.down('lg')`
    grid-template-columns: minmax(0, 1fr);
    gap: ${space[10]};

    /* The stem runs down the side here; the leaves grow out of it. */
    &::before {
      content: '';
      position: absolute;
      top: ${space[5]};
      bottom: 0;
      left: 1.25rem;
      width: 1px;
      background: linear-gradient(${color.border.strong} 80%, transparent);
      transform-origin: top;
      ${withScroll(growDown, 14, 70)}
    }
  `}
`;

const Shoot = styled.svg`
  width: 100%;
  height: 2.5rem;
  overflow: visible;
  fill: none;
  stroke: ${color.border.strong};

  path {
    stroke-width: 1.5;
    stroke-dasharray: 1;
    vector-effect: non-scaling-stroke;
  }

  ${media.down('lg')`
    display: none;
  `}
`;

const Bud = styled.svg`
  position: absolute;
  top: -0.45rem;
  left: 0;
  width: 1.5rem;
  height: 1.5rem;
  fill: ${color.accent.default};
  transform-origin: 85% 85%;

  ${media.down('lg')`
    top: 0.2rem;
  `}
`;

const Copy = styled(Stack)`
  padding: ${space[6]} ${space[8]} 0 0;

  ${media.down('lg')`
    padding: 0;
  `}
`;

const Step = styled.li<{ $order: number }>`
  position: relative;

  ${({ $order }) => css`
    ${Shoot} path {
      ${withScroll(growLine, 14 + $order * 9, 23 + $order * 9)}
    }

    ${Bud} {
      ${withScroll(openBud, 13 + $order * 9, 20 + $order * 9)}
    }
  `}

  ${media.down('lg')`
    padding-left: ${space[12]};
  `}
`;
