import { MouseEvent, useEffect, useRef } from 'react';
import styled, { keyframes } from 'styled-components';

import {
  color,
  IconButton,
  motion,
  Portal,
  shadow,
  space,
  text,
  z,
} from '@/design-system';
import useFocusTrap from '@/utils/hooks/useFocusTrap';
import NavItems from '@components/navigation/NavItems';

const slideIn = keyframes`
  0% {
    transform: translateX(100%);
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
    transform: translateX(100%);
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
          aria-label='Navigācija'
          $isOpen={isOpen}
          data-testid='mobile-nav'
        >
          <PanelHeader>
            <BrandText>Brasika</BrandText>
            <CloseButton
              ref={closeButtonRef}
              $variant='outline'
              onClick={onClose}
              aria-label='Aizvērt navigāciju'
            />
          </PanelHeader>
          <NavItems currentPath={currentPath} isMobile onItemClick={onClose} />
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

const StyledMobileNav = styled.nav<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: min(24rem, 86vw);
  padding: ${space[4]} ${space[6]} ${space[8]};
  background: ${color.bg.surface};
  border-left: 1px solid ${color.border.subtle};
  box-shadow: ${shadow.drawer};
  animation: ${({ $isOpen }) => ($isOpen ? slideIn : slideOut)} ${motion.duration.slow}
    ${motion.easing.out} forwards;
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: ${space[4]};
  margin-bottom: ${space[4]};
`;

const BrandText = styled.span`
  ${text.eyebrow}
  letter-spacing: 0.5em;
  color: ${color.text.muted};
`;

const CloseButton = styled(IconButton)`
  &::before,
  &::after {
    content: '';
    position: absolute;
    width: 1.25rem;
    height: 2px;
    border-radius: 2px;
    background: currentColor;
  }

  &::before {
    transform: rotate(45deg);
  }

  &::after {
    transform: rotate(-45deg);
  }
`;
