import { useTranslations } from 'next-intl';
import { MouseEvent, useEffect, useRef } from 'react';
import styled, { keyframes } from 'styled-components';

import Logo from '@/components/brand/Logo';
import ContactDetails from '@/components/ContactDetails';
import NavItems from '@/components/navigation/NavItems';
import {
  color,
  Icon,
  IconButton,
  motion,
  Portal,
  shadow,
  space,
  z,
} from '@/design-system';
import useFocusTrap from '@/utils/hooks/useFocusTrap';

const slideIn = keyframes`
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(0);
  }
`;

const slideOut = keyframes`
  0% {
    transform: translateX(0);
    visibility: visible;
  }
  100% {
    transform: translateX(-100%);
    visibility: hidden;
  }
`;

type MobileNavProps = {
  isOpen: boolean;
  isVisible: boolean;
  currentPath: string;
  onClose: (event?: MouseEvent) => void;
};

const MobileNav = ({
  isOpen,
  isVisible,
  currentPath,
  onClose,
}: MobileNavProps) => {
  const t = useTranslations('nav');
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useFocusTrap(panelRef, isOpen, onClose);

  // Focus the close button when the drawer opens; return focus when it closes.
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (openerRef.current) {
      openerRef.current.focus({ preventScroll: true });
      openerRef.current = null;
    }
  }, [isOpen]);

  if (!isVisible) return null;

  return (
    <Portal>
      <Container>
        <Backdrop onClick={onClose} />
        <StyledMobileNav
          ref={panelRef}
          id='mobile-nav'
          aria-label={t('menu')}
          $isOpen={isOpen}
          data-testid='mobile-nav'
        >
          <PanelHeader>
            <Logo />
            <CloseButton ref={closeButtonRef} variant='ghost' onClick={onClose} aria-label={t('closeMenu')}>
              <Icon name='close' />
            </CloseButton>
          </PanelHeader>
          <NavItems currentPath={currentPath} isMobile onItemClick={onClose} />
          <DrawerContacts>
            <ContactDetails fields={['phone', 'email']} />
          </DrawerContacts>
        </StyledMobileNav>
      </Container>
    </Portal>
  );
};

export default MobileNav;

const Container = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  z-index: ${z.overlay};
`;

const Backdrop = styled.div`
  flex-grow: 1;
  height: 100%;
  background: ${color.overlay.scrim};
  backdrop-filter: blur(2px);
`;

/** Slides in from the side its button is on. */
const StyledMobileNav = styled.nav<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(24rem, 86vw);
  padding: ${space[4]} ${space[6]} ${space[8]};
  background: ${color.bg.surface};
  border-right: 1px solid ${color.border.subtle};
  box-shadow: ${shadow.drawer};
  animation: ${({ $isOpen }) => ($isOpen ? slideIn : slideOut)} ${motion.duration.slow}
    ${motion.easing.out} forwards;
`;

/** Phone and email sit at the bottom of the drawer, in thumb reach. */
const DrawerContacts = styled.div`
  margin-top: auto;
  padding-top: ${space[8]};

  &:empty {
    display: none;
  }
`;

/** Pulled out by its own padding, so the cross lines up with the rules below. */
const CloseButton = styled(IconButton)`
  margin-right: calc(-1 * ${space[3]});
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: ${space[4]};
  margin-bottom: ${space[4]};
`;
