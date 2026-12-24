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
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  /** Pulled in with a finger it is already on its way; from the button it slides in by itself. */
  const [slidesIn] = useState(!isDragging);

  useFocusTrap(panelRef, isOpen, onClose);

  // While dragging the finger decides; let go, it transitions from there to open or closed.
  useLayoutEffect(() => {
    if (!isDragging) rootRef.current?.style.setProperty('--shown', isOpen ? '1' : '0');
  }, [rootRef, isOpen, isDragging]);

  // Move the focus into the drawer when it opens and back when it closes. The drawer itself takes
  // it: a button would show a keyboard focus ring to someone who only touched the screen.
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      panelRef.current?.focus({ preventScroll: true });
    } else if (openerRef.current) {
      openerRef.current.focus({ preventScroll: true });
      openerRef.current = null;
    }
  }, [isOpen]);

  return (
    <Portal>
      <Root ref={rootRef} inert={!isOpen} $isDragging={isDragging} $slidesIn={slidesIn}>
        <Backdrop onClick={onClose} />
        <Panel
          ref={panelRef}
          id='mobile-nav'
          tabIndex={-1}
          role='dialog'
          aria-modal='true'
          aria-label={t('menu')}
          data-testid='mobile-nav'
        >
          <PanelHeader>
            <Logo />
            <CloseButton variant='ghost' onClick={onClose} aria-label={t('closeMenu')}>
              <Icon name='close' />
            </CloseButton>
          </PanelHeader>
          <DrawerContacts>
            <ContactDetails fields={['phone', 'email']} />
          </DrawerContacts>
          <Pages>
            <NavItems currentPath={currentPath} isMobile arrives={slidesIn} onItemClick={onClose} />
          </Pages>
          <Hills viewBox='0 0 400 120' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
            <path className='far' d='M0 46C70 18 130 22 200 42S330 66 400 34V120H0Z' />
            <path className='near' d='M0 84C60 92 120 62 200 66S340 98 400 74V120H0Z' />
          </Hills>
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
const Panel = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(24rem, 86vw);
  overflow: hidden auto;
  padding: ${space[4]} ${space[6]} 0;
  background: linear-gradient(${color.bg.canvas} 45%, ${color.scene.dawn});
  box-shadow: ${shadow.drawer};
  transform: translateX(calc((var(--shown) - 1) * 100%));

  &:focus {
    outline: none;
  }
`;

/** `--shown`: 0 is tucked away, 1 is open. */
const Root = styled.div<{ $isDragging: boolean; $slidesIn: boolean }>`
  --shown: 0;
  view-transition-name: menu;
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

/** On a phone held sideways the pages come first and the rest is a scroll away. */
const LOW_SCREEN = '@media (max-height: 30rem)';

/** Up here, because the lower part belongs to the pages. */
const DrawerContacts = styled.div`
  &:empty {
    display: none;
  }

  ${LOW_SCREEN} {
    order: 1;
    padding-top: ${space[8]};
  }
`;

/** At the bottom of the drawer, where the thumb is, growing out of the hills. */
const Pages = styled.nav`
  margin-top: auto;
  padding-top: ${space[8]};

  ${LOW_SCREEN} {
    --stem-foot: ${space[2]};
    margin-top: 0;
    padding-top: 0;
  }
`;

/** Pulled out by its own padding, so the cross lines up with the rules below. */
const CloseButton = styled(IconButton)`
  margin-right: calc(-1 * ${space[3]});
`;

/** The land the site stands in goes on in the menu. It covers the foot of the stem. */
const Hills = styled.svg`
  position: relative;
  order: 1;
  flex: 0 1 6rem;
  min-height: 2rem;
  width: calc(100% + 2 * ${space[6]});
  max-width: none;
  margin: 0 calc(-1 * ${space[6]});

  .far {
    fill: ${color.scene.hillMid};
    opacity: 0.55;
  }

  .near {
    fill: ${color.scene.hillNear};
    opacity: 0.8;
  }
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: ${space[4]};
  margin-bottom: ${space[4]};
`;
