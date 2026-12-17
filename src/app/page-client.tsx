'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';

import { ActionLink, TextLink } from '@/components/ui/actions/primitives';
import { DisplayTitle, LeadText } from '@/components/ui/typography/primitives';
import { IMAGE_PRESETS } from '@/lib/imagePresets';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';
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
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isCompactViewport = useMediaQuery(`(max-width: ${theme.breakpoints.md})`);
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
    <Page>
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
          <Eyebrow>Brasika · ainavu darbi</Eyebrow>
          <Title>Ainavas, kas izskatās dabiski un kalpo ilgi</Title>
          <HeroFooter>
            <Lead>
              Projektējam, veidojam un kopjam teritorijas ar skaidru plānu,
              tīru izpildi un minimālu troksni klienta ikdienā.
            </Lead>
            <HeroActions>
              <ActionLink href='/projects' $variant='light'>
                Skatīt projektus
              </ActionLink>
              <TextLink href='/services' $inverse>
                Pakalpojumi
              </TextLink>
            </HeroActions>
          </HeroFooter>
        </HeroContent>

        <ScrollHint $visible={isScrollHintVisible} aria-hidden='true' />
      </Hero>

      {children}
    </Page>
  );
};

export default HomePageClient;

const Page = styled.main`
  position: relative;
  width: 100%;
  margin-top: calc(${theme.layout.nav.heightDesktop} * -1);
  background: ${theme.gradients.page};

  ${media.down('md')`
    margin-top: calc(${theme.layout.nav.heightMobile} * -1);
  `}
`;

const Hero = styled.section`
  position: relative;
  min-height: 100svh;
  display: flex;
  align-items: flex-end;
  overflow: clip;
  background: ${theme.palette.pine950};
  padding: calc(${theme.layout.nav.heightDesktop} + 4rem) 0
    calc(4.5rem + env(safe-area-inset-bottom));

  ${media.down('md')`
    min-height: 92svh;
    padding: calc(${theme.layout.nav.heightMobile} + 3rem) 0
      calc(3.5rem + env(safe-area-inset-bottom));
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
  background: ${theme.gradients.heroShade};
  pointer-events: none;
`;

const HeroContent = styled.div`
  position: relative;
  z-index: 1;
  width: min(${theme.layout.container.wide}, ${theme.layout.container.compactViewport});
  margin: 0 auto;
  color: ${theme.colors.white};
`;

const Eyebrow = styled.p`
  text-transform: uppercase;
  letter-spacing: ${theme.typography.eyebrowTracking};
  font-size: ${theme.typography.label};
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.textInverseSoft};
  margin-bottom: 1.25rem;
`;

const Title = styled(DisplayTitle)`
  max-width: 14ch;
  font-size: clamp(2.6rem, 7vw, 6rem);
  line-height: 1.02;
  color: ${theme.colors.white};
  text-shadow: 0 2px 30px rgba(0, 0, 0, 0.18);
`;

const HeroFooter = styled.div`
  margin-top: 2.5rem;
  padding-top: 1.75rem;
  border-top: 1px solid ${theme.colors.lineOnDarkSoft};
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;

  ${media.down('md')`
    flex-direction: column;
    align-items: flex-start;
    margin-top: 1.75rem;
    padding-top: 1.25rem;
  `}
`;

const Lead = styled(LeadText)`
  max-width: 38rem;
  color: ${theme.colors.textInverse};
`;

const HeroActions = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 1.75rem;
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
  height: 3rem;
  background: ${theme.colors.lineOnDarkStrong};
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  transition: opacity ${theme.motion.slow} ${theme.motion.easing};
  animation: ${drift} 2.4s ${theme.motion.easingEmphasized} infinite;
  pointer-events: none;

  ${media.down('md')`
    display: none;
  `}
`;
