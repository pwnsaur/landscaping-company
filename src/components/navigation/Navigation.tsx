import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import {
  color,
  Container,
  layout,
  media,
  radius,
  space,
  transition,
  z,
} from '@/design-system';
import { Link, usePathname } from '@/i18n/navigation';
import Logo from '@components/brand/Logo';
import DesktopNav from '@components/navigation/DesktopNav';
import HamburgerIcon from '@components/navigation/HamburgerIcon';
import LanguageSwitcher from '@components/navigation/LanguageSwitcher';
import MobileNav from '@components/navigation/MobileNav';
import useBodyScrollLock from '@utils/hooks/useBodyScrollLock';
import useIsMobile from '@utils/hooks/useIsMobile';

const MOBILE_NAV_ANIMATION_MS = 300;
const NAV_VISIBILITY_SCROLL_THRESHOLD = 100;

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isNavBarVisible, setIsNavBarVisible] = useState(true);
  const menuVisibilityTimeoutRef = useRef<number | null>(null);
  const prevScrollPosRef = useRef(0);
  const startUpwardsScrollPosRef = useRef<number | null>(null);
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

  useEffect(() => {
    closeMenu();
  }, [pathname]);

  useEffect(() => {
    if (!isMobile && isOpen) {
      closeMenu();
    }
  }, [isMobile, isOpen]);

  useEffect(() => {
    if (menuVisibilityTimeoutRef.current !== null) {
      window.clearTimeout(menuVisibilityTimeoutRef.current);
      menuVisibilityTimeoutRef.current = null;
    }

    if (isOpen) {
      setIsVisible(true);
      return;
    }

    menuVisibilityTimeoutRef.current = window.setTimeout(() => {
      setIsVisible(false);
      menuVisibilityTimeoutRef.current = null;
    }, MOBILE_NAV_ANIMATION_MS);

    return () => {
      if (menuVisibilityTimeoutRef.current !== null) {
        window.clearTimeout(menuVisibilityTimeoutRef.current);
        menuVisibilityTimeoutRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollPos = window.scrollY;
      const prevScrollPos = prevScrollPosRef.current;
      const startUpwardsScrollPos = startUpwardsScrollPosRef.current;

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
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <Bar $isNavBarVisible={isNavBarVisible}>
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
      <MobileNav
        currentPath={currentPath}
        isVisible={isVisible}
        isOpen={isOpen}
        onClose={closeMenu}
      />
    </>
  );
};

export default Navigation;

const Bar = styled.div<{ $isNavBarVisible: boolean }>`
  position: sticky;
  top: 0;
  z-index: ${z.nav};
  width: 100%;
  background: ${color.bg.glass};
  backdrop-filter: blur(14px);
  border-bottom: 1px solid ${color.border.subtle};
  transform: translateY(${({ $isNavBarVisible }) => ($isNavBarVisible ? '0' : '-100%')});
  ${transition('transform', 'slow', 'emphasized')}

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
  gap: ${space[3]};
`;

const HamburgerWrapper = styled.div`
  display: none;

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
