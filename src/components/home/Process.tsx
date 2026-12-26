'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import styled, { css } from 'styled-components';

import Garden from '@/components/garden/Garden';
import { walkToStep } from '@/components/garden/walkToStep';
import Band from '@/components/page/Band';
import {
  aroundHeld,
  color,
  Container,
  distance,
  HELD_OVERHANG,
  heldInPlace,
  hover,
  LEAF_PATH,
  media,
  motion,
  Reveal,
  space,
  Split,
  Stack,
  Text,
  transition,
  z,
} from '@/design-system';

const STEPS = [
  { name: 'visitName', text: 'visitText' },
  { name: 'planName', text: 'planText' },
  { name: 'buildName', text: 'buildText' },
  { name: 'careName', text: 'careText' },
] as const;

/**
 * How the work goes. The section stays in place while the visitor scrolls: an empty plot turns
 * into a plan and the plan into a garden, and the step that is happening opens beside it. Pressing
 * the name of another step walks the page there.
 * With reduced motion and on very low screens it is a finished garden above four steps; without
 * scripts, just the steps.
 */
const Process = () => {
  const t = useTranslations('home');
  const trackRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const isFollowing = useRef(false);
  const stopWalking = useRef<() => void>(undefined);
  useEffect(() => () => stopWalking.current?.(), []);

  const openStep = (index: number) => {
    if (index === active || !trackRef.current) return;
    stopWalking.current?.();
    stopWalking.current = walkToStep(trackRef.current, index);
  };

  const followStory = useCallback((story: number) => {
    stepsRef.current?.style.setProperty('--story', String(story));
    const follow = () => setActive(Math.min(STEPS.length - 1, Math.floor(story)));
    if (isFollowing.current) {
      follow();
    } else {
      // Arriving in the middle (Back button): open the right step in the same frame as the garden.
      isFollowing.current = true;
      flushSync(follow);
    }
  }, []);

  return (
    <Band>
      <Container>
        <Reveal>
          <Split ratio={[1.15, 0.85]} align='end' stackedGap='next'>
            <Stack gap='close'>
              <Text variant='eyebrow'>{t('approachEyebrow')}</Text>
              <Text variant='title' as='h2'>
                {t('approachTitle')}
              </Text>
            </Stack>
            <Text tone='muted'>{t('approachText')}</Text>
          </Split>
        </Reveal>
      </Container>

      <Track ref={trackRef}>
        <Stage>
          <View>
            <Picture trackRef={trackRef} textRef={stepsRef} onStory={followStory} />
            <StageContent>
              <Steps ref={stepsRef}>
                {STEPS.map(({ name, text }, index) => (
                  <Step key={name} $order={index} $isActive={index === active} $isReached={index <= active}>
                    <Bud viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
                      <path d={LEAF_PATH} />
                    </Bud>
                    <Name variant='heading' as='h3' id={`step-${name}`}>
                      {t(name)}
                    </Name>
                    <Details>
                      <Text tone='muted'>{t(text)}</Text>
                    </Details>
                    <OpenStep
                      type='button'
                      aria-labelledby={`step-${name}`}
                      aria-current={index === active ? 'step' : undefined}
                      onClick={() => openStep(index)}
                    />
                  </Step>
                ))}
              </Steps>
            </StageContent>
          </View>
        </Stage>
      </Track>
    </Band>
  );
};

export default Process;

/** When the section is held in place. `--garden-held` tells the garden about it. */
const held = (...args: Parameters<typeof css>) => css`
  @media ${media.query.wantsMotion} and (scripting: enabled) and (min-height: 32rem) {
    ${css(...args)}
  }
`;

/** Its extra height is the distance the story takes to scroll through. */
const Track = styled.div`
  ${held`
    height: 400svh;
    ${aroundHeld}
  `}
`;

const Stage = styled.div`
  position: relative;

  ${held`
    /* Phones and tablets: the picture above, and always enough room below for the open step. */
    --picture: min(58%, 100% - 19.75rem);
    position: sticky;
    top: 0;
    /* All of the screen, but only its children say so (heldInPlace). */
    height: 80svh;
    margin-bottom: 20svh;
    ${heldInPlace}
  `}
`;

/** All of the screen, over the sides and the lower edge of the stage. */
const View = styled.div`
  position: relative;

  ${held`
    position: absolute;
    inset: 0 ${HELD_OVERHANG} auto;
    height: 100svh;
    overflow: clip;
  `}
`;

const Picture = styled(Garden)`
  width: 100%;
  height: clamp(20rem, 56vw, 38rem);

  @media (scripting: none) {
    display: none;
  }

  ${held`
    --garden-held: 1;
    position: absolute;
    inset: 0;
    height: 100%;

    ${media.down('lg')`
      height: var(--picture);
    `}
  `}
`;

const StageContent = styled(Container)`
  ${held`
    position: relative;
    z-index: ${z.raised};
    display: flex;
    align-items: center;
    height: 100%;

    ${media.down('lg')`
      align-items: flex-start;
      height: auto;
      top: var(--picture);
    `}
  `}
`;

const Steps = styled.ol`
  --story: 0;
  display: grid;
  gap: ${distance.next};
  /* One, two or all four beside each other, never three and one. */
  grid-template-columns: repeat(auto-fit, minmax(max(14rem, 40%), 1fr));

  ${media.up('lg')`
    grid-template-columns: repeat(4, minmax(0, 1fr));
  `}

  ${held`
    gap: 0;
    grid-template-columns: minmax(0, 1fr);
    width: 100%;
    max-width: 21rem;

    ${media.down('lg')`
      max-width: 34rem;
    `}
  `}
`;

const Bud = styled.svg`
  width: 1.5rem;
  height: 1.5rem;
  fill: ${color.accent.default};

  ${held`
    position: absolute;
    top: 0.35rem;
    left: 0;
    transform-origin: 85% 85%;
    ${transition(['scale', 'opacity'], 'slower', 'out')}
  `}
`;

const Name = styled(Text)`
  ${held`
    ${transition('color', 'slow')}
  `}
`;

const Details = styled.div`
  margin-top: ${distance.same};

  ${held`
    /* Over the button: words that can be selected. */
    position: relative;
    z-index: ${z.raised};
    display: grid;
    margin-top: 0;
    ${transition(['grid-template-rows', 'opacity'], 'slower', 'out')}

    > * {
      min-height: 0;
      overflow: hidden;
    }
  `}
`;

/** All of the step. Where nothing is held in place all four are open, and there is nothing to press. */
const OpenStep = styled.button`
  display: none;

  ${held`
    display: block;
    position: absolute;
    inset: 0;

    &[aria-current] {
      cursor: default;
    }
  `}
`;

const Step = styled.li<{ $order: number; $isActive: boolean; $isReached: boolean }>`
  position: relative;

  ${({ $order, $isActive, $isReached }) => held`
    padding: 0 0 ${distance.next} ${space[12]};

    /* The stem: a faint line, and over it the part that has grown. */
    &:not(:last-child)::before,
    &::after {
      content: '';
      position: absolute;
      top: ${space[5]};
      bottom: calc(${space[5]} * -1);
      left: 1.25rem;
      width: 1px;
      background: ${color.border.subtle};
    }

    &::after {
      background: ${color.accent.default};
      transform-origin: top;
      transform: scaleY(clamp(0, var(--story) - ${$order}, 1));
    }

    &:last-child::after {
      bottom: ${space[4]};
      background: linear-gradient(${color.accent.default}, transparent);
    }

    ${Bud} {
      scale: ${$isReached ? 1 : 0.4};
      opacity: ${$isReached ? 1 : 0.5};
    }

    ${Name} {
      color: ${$isActive ? color.text.strong : color.text.subtle};
    }

    ${Details} {
      grid-template-rows: ${$isActive ? '1fr' : '0fr'};
      opacity: ${$isActive ? 1 : 0};
      padding-top: ${$isActive ? distance.same : 0};
    }

    ${!$isActive && css`
      &:active :is(${Bud}, ${Name}) {
        transition-duration: ${motion.duration.fast};
      }

      ${hover`
        ${Bud} {
          scale: ${$isReached ? 1.15 : 0.75};
          opacity: 1;
        }

        ${Name} {
          color: ${color.text.strong};
        }
      `}
    `}

    ${media.down('lg')`
      /* As high as a thumb while it is closed. The last one takes no room for that. */
      padding-bottom: ${space[4]};

      &:last-child {
        padding-bottom: 0;

        ${OpenStep} {
          bottom: calc(${space[4]} * -1);
        }
      }
    `}
  `}
`;
