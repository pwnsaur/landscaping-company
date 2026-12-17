'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';

import {
  ButtonLink,
  color,
  Container,
  Inline,
  layout,
  media,
  motion,
  Page,
  shadow,
  space,
  Stack,
  Text,
  TextLink,
  transition,
  z,
} from '@/design-system';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import useMediaQuery from '@/utils/hooks/useMediaQuery';
import bacgroundImageThree from '@assets/bacgroundImageThree.jpg';

const HERO_SCROLL_HINT_THRESHOLD = 20;

type HomePageClientProps = {
  children?: ReactNode;
};

const HomePageClient = ({ children }: HomePageClientProps) => {
  const heroRef = useRef<HTMLElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);
  const [isScrollHintVisible, setIsScrollHintVisible] = useState(true);
  const prefersReducedMotion = useMediaQuery(media.query.reducedMotion);
  const isCompactViewport = useMediaQuery(media.query.down('md'));
  const canUseParallax = !prefersReducedMotion && !isCompactViewport;

  useEffect(() => {
    const hero = heroRef.current;
    const layer = parallaxLayerRef.current;

    if (!hero || !layer) {
      return;
    }

    if (!canUseParallax) {
      layer.style.transform = 'translate3d(0, 0, 0) scale(1.03)';
      return;
    }

    let rafId = 0;
    let isVisible = true;

    const updateParallax = () => {
      rafId = 0;

      if (!isVisible) {
        return;
      }

      const heroRect = hero.getBoundingClientRect();
      const travelRange = hero.offsetHeight + window.innerHeight;
      const progress = Math.min(
        Math.max((window.innerHeight - heroRect.top) / travelRange, 0),
        1
      );

      const translateY = (progress - 0.5) * 120;
      const scale = 1.04;

      layer.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
    };

    const requestUpdate = () => {
      if (rafId) {
        return;
      }

      rafId = window.requestAnimationFrame(updateParallax);
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = Boolean(entry?.isIntersecting);

          if (isVisible) {
            requestUpdate();
          }
        },
        {
          threshold: 0,
          rootMargin: '220px 0px',
        }
      );

      observer.observe(hero);
    }

    requestUpdate();

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [canUseParallax]);

  useEffect(() => {
    const updateScrollHintVisibility = () => {
      const nextVisibility = window.scrollY < HERO_SCROLL_HINT_THRESHOLD;
      setIsScrollHintVisible((currentVisibility) =>
        currentVisibility === nextVisibility ? currentVisibility : nextVisibility
      );
    };

    updateScrollHintVisibility();
    window.addEventListener('scroll', updateScrollHintVisibility, {
      passive: true,
    });

    return () => {
      window.removeEventListener('scroll', updateScrollHintVisibility);
    };
  }, []);

  return (
    <HomePage $flush>
      <Hero ref={heroRef}>
        <ParallaxLayer ref={parallaxLayerRef}>
          <StyledImage
            src={bacgroundImageThree}
            alt=''
            fill
            quality={IMAGE_PRESETS.homeHero.quality}
            sizes={IMAGE_PRESETS.homeHero.sizes}
            placeholder='blur'
            preload
          />
        </ParallaxLayer>
        <HeroShade />

        <HeroContent>
          <Stack $gap={5}>
            <Text variant='eyebrow' tone='inverseMuted'>
              Brasika · ainavu darbi
            </Text>
            <Title variant='display' tone='inverse'>
              Ainavas, kas izskatās dabiski un kalpo ilgi
            </Title>
          </Stack>
          <HeroFooter>
            <Text variant='lead' tone='inverse' measure>
              Projektējam, veidojam un kopjam teritorijas ar skaidru plānu, tīru
              izpildi un minimālu troksni klienta ikdienā.
            </Text>
            <Inline $gap={7} $wrap={false}>
              <ButtonLink href='/projects' $variant='light'>
                Skatīt projektus
              </ButtonLink>
              <TextLink href='/services' $tone='inverse'>
                Pakalpojumi
              </TextLink>
            </Inline>
          </HeroFooter>
        </HeroContent>

        <ScrollHint $visible={isScrollHintVisible} aria-hidden='true' />
      </Hero>

      {children}
    </HomePage>
  );
};

export default HomePageClient;

/** The hero sits under the sticky nav bar, so the page starts one nav height higher. */
const HomePage = styled(Page)`
  gap: 0;
  margin-top: calc(${layout.navHeight} * -1);
`;

const Hero = styled.section`
  position: relative;
  display: flex;
  align-items: flex-end;
  min-height: 100svh;
  overflow: clip;
  background: ${color.bg.inverseDeep};
  padding: calc(${layout.navHeight} + ${space[16]}) 0
    calc(${space[16]} + env(safe-area-inset-bottom));

  ${media.down('md')`
    min-height: 92svh;
    padding-bottom: calc(${space[14]} + env(safe-area-inset-bottom));
  `}
`;

const ParallaxLayer = styled.div`
  position: absolute;
  inset: -8% 0;
  transform: translate3d(0, 0, 0) scale(1.03);
  will-change: transform;
  pointer-events: none;
`;

const StyledImage = styled(Image)`
  object-fit: cover;
`;

const HeroShade = styled.div`
  position: absolute;
  inset: 0;
  background: ${color.overlay.heroShade};
  pointer-events: none;
`;

const HeroContent = styled(Container)`
  position: relative;
  z-index: ${z.raised};
`;

const Title = styled(Text)`
  max-width: 14ch;
  text-shadow: ${shadow.textOnImage};
`;

const HeroFooter = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: ${space[8]};
  margin-top: ${space[10]};
  padding-top: ${space[7]};
  border-top: 1px solid ${color.border.inverse};

  ${media.down('md')`
    flex-direction: column;
    align-items: flex-start;
    margin-top: ${space[7]};
    padding-top: ${space[5]};
  `}
`;

const drift = keyframes`
  0% { transform: scaleY(0); transform-origin: top; }
  45% { transform: scaleY(1); transform-origin: top; }
  55% { transform: scaleY(1); transform-origin: bottom; }
  100% { transform: scaleY(0); transform-origin: bottom; }
`;

const ScrollHint = styled.span<{ $visible: boolean }>`
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 1px;
  height: ${space[12]};
  background: ${color.border.inverseStrong};
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  ${transition(['opacity'], 'slow')}
  animation: ${drift} 2.4s ${motion.easing.emphasized} infinite;
  pointer-events: none;

  ${media.down('md')`
    display: none;
  `}
`;
