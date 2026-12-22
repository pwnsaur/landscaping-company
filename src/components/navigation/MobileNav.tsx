import { useTranslations } from 'next-intl';
import {
  type MouseEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import styled, { css, keyframes } from 'styled-components';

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
  transition,
  z,
} from '@/design-system';
import useFocusTrap from '@/utils/hooks/useFocusTrap';

type DrawerProps = {
  isOpen: boolean;
  /** Following a finger: `useDrawerSwipe` moves it, nothing animates. */
  isDragging?: boolean;
  drawerRef?: RefObject<HTMLDivElement | null>;
  currentPath: string;
  onClose: (event?: MouseEvent) => void;
};

/** The phone menu, on the page only while some of it can be seen. */
const MobileNav = ({ isVisible, ...drawer }: DrawerProps & { isVisible: boolean }) =>
  isVisible ? <Drawer {...drawer} /> : null;

const Drawer = ({ isOpen, isDragging = false, drawerRef, currentPath, onClose }: DrawerProps) => {
  const t = useTranslations('nav');
  const ownRef = useRef<HTMLDivElement>(null);
  const rootRef = drawerRef ?? ownRef;
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  /** Pulled in with a finger it is already on its way; from the button it slides in by itself. */
  const [slidesIn] = useState(!isDragging);

  useFocusTrap(panelRef, isOpen, onClose);

  // While dragging the finger decides; let go, it transitions from there to open or closed.
  useLayoutEffect(() => {
    if (!isDragging) rootRef.current?.style.setProperty('--shown', isOpen ? '1' : '0');
  }, [rootRef, isOpen, isDragging]);

  // Move the focus into the drawer when it opens and back when it closes. After a swipe the
  // drawer itself takes it: on the button it would show a keyboard focus ring.
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      (slidesIn ? closeButtonRef : panelRef).current?.focus({ preventScroll: true });
    } else if (openerRef.current) {
      openerRef.current.focus({ preventScroll: true });
      openerRef.current = null;
    }
  }, [isOpen, slidesIn]);

  return (
    <Portal>
      <Root ref={rootRef} inert={!isOpen} $isDragging={isDragging} $slidesIn={slidesIn}>
        <Backdrop onClick={onClose} />
        <Panel
          ref={panelRef}
          id='mobile-nav'
          tabIndex={-1}
          aria-label={t('menu')}
          data-testid='mobile-nav'
        >
          <PanelHeader>
            <Logo />
            <CloseButton ref={closeButtonRef} variant='ghost' onClick={onClose} aria-label={t('closeMenu')}>
              <Icon name='close' />
            </CloseButton>
          </PanelHeader>
          <NavItems currentPath={currentPath} isMobile arrives={slidesIn} onItemClick={onClose} />
          <DrawerContacts>
            <ContactDetails fields={['phone', 'email']} />
          </DrawerContacts>
        </Panel>
      </Root>
    </Portal>
  );
};

export default MobileNav;

const slideIn = keyframes`
  from { transform: translateX(-100%); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
`;

const Backdrop = styled.div`
  position: absolute;
  inset: 0;
  background: ${color.overlay.scrim};
  opacity: var(--shown);
`;

/** Comes in from the side its button is on. */
const Panel = styled.nav`
  position: absolute;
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
  transform: translateX(calc((var(--shown) - 1) * 100%));

  &:focus {
    outline: none;
  }
`;

/** `--shown`: 0 is tucked away, 1 is open. */
const Root = styled.div<{ $isDragging: boolean; $slidesIn: boolean }>`
  --shown: 0;
  position: fixed;
  inset: 0;
  z-index: ${z.overlay};
  overflow: clip;

  ${({ $isDragging }) =>
    !$isDragging &&
    css`
      ${Backdrop} {
        ${transition('opacity', 'slow', 'out')}
      }

      ${Panel} {
        ${transition('transform', 'slow', 'out')}
      }
    `}

  ${({ $slidesIn }) =>
    $slidesIn &&
    css`
      ${Backdrop} {
        animation: ${fadeIn} ${motion.duration.slow} ${motion.easing.out};
      }

      ${Panel} {
        animation: ${slideIn} ${motion.duration.slow} ${motion.easing.out};
      }
    `}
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
