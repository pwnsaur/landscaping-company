import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import { createBarMovement } from '@/components/navigation/barMovement';
import DesktopNav from '@/components/navigation/DesktopNav';
import { createDrawerMovement } from '@/components/navigation/drawerMovement';
import HamburgerIcon from '@/components/navigation/HamburgerIcon';
import LanguageSwitcher from '@/components/navigation/LanguageSwitcher';
import MobileNav from '@/components/navigation/MobileNav';
import useDrawerSwipe from '@/components/navigation/useDrawerSwipe';
import {
  color,
  Container,
  easyToHit,
  frosted,
  layout,
  media,
  radius,
  space,
  z,
} from '@/design-system';
import { Link, usePathname } from '@/i18n/navigation';
import useBodyScrollLock from '@/utils/hooks/useBodyScrollLock';
import useIsMobile from '@/utils/hooks/useIsMobile';
import { notePage } from '@/utils/pageReturn';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  /** Some of the menu can be seen: also while a finger pulls it in, and until it has slid away. */
  const [isOut, setIsOut] = useState(false);
  const [movement] = useState(() => createDrawerMovement(() => setIsOut(false)));
  const [barMovement] = useState(createBarMovement);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const currentPath = pathname || '/';

  useBodyScrollLock(isOpen);

  const closeMenu = () => {
    setIsOpen(false);
  };

  const toggleMenu = () => {
    setIsOut(true);
    setIsOpen((current) => !current);
  };

  useDrawerSwipe({
    isEnabled: isMobile,
    movement,
    onDragStart: () => flushSync(() => setIsOut(true)),
    onDragEnd: (open, velocity) => {
      movement.settle(open ? 1 : 0, velocity);
      setIsOpen(open);
    },
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it is still open in the first frame of the next page, and slides away from there
    closeMenu();
  }, [pathname]);

  useLayoutEffect(() => barMovement.attach(trackRef.current!, barRef.current!), [barMovement]);

  useLayoutEffect(() => {
    barMovement.arrive();
    notePage();
  }, [barMovement, pathname]);

  useEffect(() => {
    if (!isMobile && isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the window has grown wider than the menu is for, and it should not be open when it is narrow again
      closeMenu();
    }
  }, [isMobile, isOpen]);

  return (
    <>
      <Room />
      <Track ref={trackRef}>
        <Bar
          ref={barRef}
          onFocus={({ target }) => barMovement.pin(target.matches(':focus-visible'))}
          onBlur={() => barMovement.pin(false)}
        >
          <Header>
            <BrandRow>
              <HamburgerWrapper>
                <HamburgerIcon isOpen={isOpen} onClick={toggleMenu} />
              </HamburgerWrapper>
              <HomeLink href='/'>
                <Logo />
              </HomeLink>
            </BrandRow>
            <DesktopNav currentPath={currentPath} />
            <Languages>
              <LanguageSwitcher />
            </Languages>
          </Header>
        </Bar>
      </Track>
      <MobileNav
        movement={movement}
        currentPath={currentPath}
        isVisible={isOpen || isOut}
        isOpen={isOpen}
        onClose={closeMenu}
      />
    </>
  );
};

export default Navigation;

const HEIGHT = `calc(${layout.navHeight} + 1px)`;

/** The bar has its place at the top of the page, wherever it is just now. */
const Room = styled.div`
  flex: none;
  height: ${HEIGHT};
`;

/** How far down the page the bar may go. `barMovement` makes it longer and shorter. */
const Track = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  z-index: ${z.nav};
  width: 100%;
  height: ${HEIGHT};
  max-height: 100%;
  pointer-events: none;

  /* The keyboard is in the bar. Said here as well, because Chrome looks where it is before barMovement hears of it. */
  &:has(:focus-visible) {
    height: 100% !important;
  }
`;

/** `--over`: 0 at the top of the page, where it is a part of it (no fill, no line), 1 where it lies over it. */
const Bar = styled.div`
  view-transition-name: header;
  position: sticky;
  top: 0;
  --fill: calc(var(--over, 0) * 100%);
  border-bottom: 1px solid color-mix(in srgb, ${color.border.subtle} var(--fill), transparent);
  background: color-mix(in srgb, ${color.bg.glass} var(--fill), transparent);
  ${frosted}
  pointer-events: auto;

  /* It is never in the way of itself: the keyboard comes here without the page being scrolled. */
  a,
  button {
    scroll-margin-top: calc(-1 * ${layout.navHeight});
  }
`;

const Header = styled(Container).attrs({ as: 'header' })`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};
  min-height: ${layout.navHeight};
`;

const BrandRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${space[1]};
`;

/** Pulled out by the button's own padding, so the icon lines up with the page edge. */
const HamburgerWrapper = styled.div`
  display: none;
  margin-left: calc(${space[3]} * -1);

  ${media.down('lg')`
    display: flex;
  `}
`;

/** Set apart from the page links on desktop by a hairline. */
const Languages = styled.div`
  display: flex;
  padding-left: ${space[3]};
  border-left: 1px solid ${color.border.subtle};

  ${media.down('lg')`
    padding-left: 0;
    border-left: none;
  `}
`;

const HomeLink = styled(Link)`
  ${easyToHit}
  display: flex;
  align-items: center;
  border-radius: ${radius.sm};
`;
