import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import styled, { css } from 'styled-components';

import Logo from '@/components/brand/Logo';
import DesktopNav from '@/components/navigation/DesktopNav';
import HamburgerIcon from '@/components/navigation/HamburgerIcon';
import LanguageSwitcher from '@/components/navigation/LanguageSwitcher';
import MobileNav from '@/components/navigation/MobileNav';
import useDrawerSwipe from '@/components/navigation/useDrawerSwipe';
import {
  color,
  Container,
  frosted,
  layout,
  media,
  radius,
  space,
  transition,
  z,
} from '@/design-system';
import { Link, usePathname } from '@/i18n/navigation';
import useBodyScrollLock from '@/utils/hooks/useBodyScrollLock';
import useIsMobile from '@/utils/hooks/useIsMobile';
import { isRestoringPage, notePage } from '@/utils/pageReturn';

const MOBILE_NAV_ANIMATION_MS = 300;
const NAV_VISIBILITY_SCROLL_THRESHOLD = 100;
/** Up to here the bar is part of the page: no fill, no line. */
const TOP_THRESHOLD = 8;

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  /** The menu is being pulled in or pushed back with a finger. */
  const [isDragging, setIsDragging] = useState(false);
  /** Stays true while the menu slides away. */
  const [isVisible, setIsVisible] = useState(false);
  const [isNavBarVisible, setIsNavBarVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const drawerRef = useRef<HTMLDivElement>(null);
  const prevScrollPosRef = useRef(0);
  const startUpwardsScrollPosRef = useRef<number | null>(null);
  /** Whether the bar was showing, by page. */
  const barStatesRef = useRef(new Map<string, boolean>());
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const currentPath = pathname || '/';

  useBodyScrollLock(isOpen);

  const closeMenu = () => {
    setIsOpen(false);
  };

  const toggleMenu = () => {
    setIsOpen((current) => !current);
  };

  useDrawerSwipe({
    isEnabled: isMobile,
    isOpen,
    drawerRef,
    onDragStart: () => flushSync(() => setIsDragging(true)),
    onDragEnd: (open) => {
      setIsDragging(false);
      setIsOpen(open);
    },
  });

  useEffect(() => {
    closeMenu();
  }, [pathname]);

  // Back and Forward: the bar is where it was when the visitor left that page.
  useEffect(() => {
    const restoreBar = () => {
      if (isRestoringPage()) {
        setIsNavBarVisible(barStatesRef.current.get(window.location.pathname) ?? true);
      }
    };

    window.addEventListener('popstate', restoreBar);
    return () => window.removeEventListener('popstate', restoreBar);
  }, []);

  useEffect(notePage, [pathname]);

  useEffect(() => {
    barStatesRef.current.set(window.location.pathname, isNavBarVisible);
  }, [pathname, isNavBarVisible]);

  useEffect(() => {
    if (!isMobile && isOpen) {
      closeMenu();
    }
  }, [isMobile, isOpen]);

  useEffect(() => {
    if (isOpen || isDragging) {
      setIsVisible(true);
      return;
    }

    const timeout = window.setTimeout(() => setIsVisible(false), MOBILE_NAV_ANIMATION_MS);

    return () => window.clearTimeout(timeout);
  }, [isOpen, isDragging]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollPos = window.scrollY;

      if (isRestoringPage()) {
        // Nobody is scrolling: the page jumps back to where it was, and the bar with it.
        flushSync(() => setIsAtTop(currentScrollPos <= TOP_THRESHOLD));
        prevScrollPosRef.current = currentScrollPos;
        startUpwardsScrollPosRef.current = null;
        return;
      }

      const prevScrollPos = prevScrollPosRef.current;
      const startUpwardsScrollPos = startUpwardsScrollPosRef.current;

      setIsAtTop(currentScrollPos <= TOP_THRESHOLD);

      if (currentScrollPos <= NAV_VISIBILITY_SCROLL_THRESHOLD) {
        setIsNavBarVisible(true);
        startUpwardsScrollPosRef.current = null;
      } else if (currentScrollPos < prevScrollPos) {
        if (startUpwardsScrollPos === null) {
          startUpwardsScrollPosRef.current = prevScrollPos;
        } else if (
          startUpwardsScrollPos - currentScrollPos >= NAV_VISIBILITY_SCROLL_THRESHOLD
        ) {
          setIsNavBarVisible(true);
          startUpwardsScrollPosRef.current = null;
        }
      } else if (currentScrollPos > prevScrollPos) {
        setIsNavBarVisible(false);
        startUpwardsScrollPosRef.current = null;
      }

      prevScrollPosRef.current = currentScrollPos;
    };

    prevScrollPosRef.current = window.scrollY;
    setIsAtTop(window.scrollY <= TOP_THRESHOLD);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <Bar $isNavBarVisible={isNavBarVisible} $isAtTop={isAtTop}>
        <Header>
          <BrandRow>
            <HamburgerWrapper>
              <HamburgerIcon isOpen={isOpen} onClick={toggleMenu} />
            </HamburgerWrapper>
            <HomeLink href='/'>
              <Logo />
            </HomeLink>
          </BrandRow>
          {/* The home page opens with a contact button; this one fills in once that is behind. */}
          <DesktopNav currentPath={currentPath} isQuiet={isAtTop && currentPath === '/'} />
          <Languages>
            <LanguageSwitcher />
          </Languages>
        </Header>
      </Bar>
      <MobileNav
        drawerRef={drawerRef}
        currentPath={currentPath}
        isVisible={isVisible || isDragging}
        isOpen={isOpen}
        isDragging={isDragging}
        onClose={closeMenu}
      />
    </>
  );
};

export default Navigation;

const Bar = styled.div<{ $isNavBarVisible: boolean; $isAtTop: boolean }>`
  view-transition-name: header;
  position: sticky;
  top: 0;
  z-index: ${z.nav};
  width: 100%;
  border-bottom: 1px solid ${color.border.subtle};
  background: ${color.bg.glass};
  ${frosted}
  ${({ $isAtTop }) =>
    $isAtTop &&
    css`
      border-color: transparent;
      background: transparent;
      backdrop-filter: none;
    `}
  transform: translateY(${({ $isNavBarVisible }) => ($isNavBarVisible ? '0' : '-100%')});
  ${transition(['transform', 'background-color', 'border-color'], 'slow', 'emphasized')}

  /* Tabbing into the bar while it is tucked away brings it back. */
  &:has(:focus-visible) {
    transform: none;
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
  display: flex;
  align-items: center;
  border-radius: ${radius.sm};
`;
