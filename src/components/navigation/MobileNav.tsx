import { useTranslations } from 'next-intl';
import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import type { DrawerMovement } from '@/components/navigation/drawerMovement';
import NavItems from '@/components/navigation/NavItems';
import DirectLink from '@/components/page/DirectLink';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import {
  color,
  distance,
  Icon,
  IconButton,
  ScreenTop,
  shadow,
  space,
  WholeScreen,
} from '@/design-system';
import { phoneHref } from '@/lib/siteSettings';
import useFocusTrap from '@/utils/hooks/useFocusTrap';
import { moveFocus } from '@/utils/moveFocus';

type DrawerProps = {
  isOpen: boolean;
  /** Moves it: to its place from here, after a finger from `useDrawerSwipe`. */
  movement: DrawerMovement;
  currentPath: string;
  onClose: (event?: MouseEvent) => void;
};

/** The phone menu, on the page only while some of it can be seen. */
const MobileNav = ({ isVisible, ...drawer }: DrawerProps & { isVisible: boolean }) =>
  isVisible ? <Drawer {...drawer} /> : null;

const Drawer = ({ isOpen, movement, currentPath, onClose }: DrawerProps) => {
  const t = useTranslations('nav');
  const { phone, email } = useSiteSettings();
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  /** From the button it slides in by itself; pulled in with a finger it is already on its way. */
  const [slidesIn] = useState(isOpen);

  useFocusTrap(panelRef, isOpen, onClose);

  useLayoutEffect(
    () => movement.attach(panelRef.current!, backdropRef.current!),
    [movement]
  );

  // Let go by a finger it is on its way already, at the finger's speed.
  useLayoutEffect(() => {
    const place = isOpen ? 1 : 0;
    if (movement.target() !== place) movement.settle(place);
  }, [movement, isOpen]);

  // Move the focus into the drawer when it opens and back when it closes. The drawer itself takes
  // it: a button would show a keyboard focus ring to someone who only touched the screen.
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      panelRef.current?.focus({ preventScroll: true });
    } else if (openerRef.current) {
      moveFocus(openerRef.current);
      openerRef.current = null;
    }
  }, [isOpen]);

  return (
    <Root>
        <Backdrop ref={backdropRef} inert={!isOpen} onClick={onClose} />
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
            {phone && <DirectLink href={phoneHref(phone)}>{phone}</DirectLink>}
            {email && <DirectLink href={`mailto:${email}`}>{email}</DirectLink>}
          </DrawerContacts>
          <Pages>
            <NavItems currentPath={currentPath} isMobile arrives={slidesIn} onItemClick={onClose} />
          </Pages>
          <Hills viewBox='0 0 400 120' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
            <path className='far' d='M0 46C70 18 130 22 200 42S330 66 400 34V120H0Z' />
            <path className='near' d='M0 84C60 92 120 62 200 66S340 98 400 74V120H0Z' />
          </Hills>
        </Panel>
        <ScreenTop colour={color.bg.canvas} />
    </Root>
  );
};

export default MobileNav;

/** While the menu slides away, the page behind it can be touched again: only what is in here takes a touch. */
const Root = styled(WholeScreen)`
  view-transition-name: menu;
`;

const Backdrop = styled.div`
  position: absolute;
  inset: calc(-1 * var(--beyond-screen)) 0;
  background: ${color.overlay.scrim};
  opacity: 0;
  will-change: opacity;
  pointer-events: auto;
`;

/** How much of the hills is there: the evening sky of the menu shows through. */
const FAR = '55%';
const NEAR = '80%';

/** What the foot of the hills looks like. */
const LAND = `color-mix(in srgb, ${color.scene.hillNear} ${NEAR}, color-mix(in srgb, ${color.scene.hillMid} ${FAR}, ${color.scene.dawn}))`;

/** Comes in from the side its button is on. `drawerMovement` moves it. */
const Panel = styled.div`
  position: absolute;
  inset-block: calc(-1 * var(--beyond-screen));
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(24rem, 86vw);
  overflow: hidden auto;
  /* Clear of the camera on a phone held sideways. */
  --side: max(${space[6]}, env(safe-area-inset-left, 0px));
  padding: calc(${space[4]} + var(--beyond-screen)) ${space[6]} 0 var(--side);
  background: linear-gradient(${color.bg.canvas} 45%, ${color.scene.dawn} calc(100% - var(--beyond-screen)));
  box-shadow: ${shadow.drawer};
  transform: translateX(-100%);
  will-change: transform;
  pointer-events: auto;
  /* It scrolls by itself, so it doesn't get this from the page (useDrawerSwipe). */
  touch-action: var(--touch-action, auto);

  &:focus {
    outline: none;
  }

  /* On iPhones the land goes on behind the address bar. */
  &::after {
    content: '';
    order: 2;
    flex: none;
    height: var(--beyond-screen);
    margin: 0 calc(-1 * ${space[6]}) 0 calc(-1 * var(--side));
    background: ${LAND};
  }
`;

/** On a phone held sideways the pages come first and the rest is a scroll away. */
const LOW_SCREEN = '@media (max-height: 30rem)';

/** Up here, because the lower part belongs to the pages. */
const DrawerContacts = styled.div`
  display: grid;
  justify-items: start;
  gap: ${distance.close};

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
  width: calc(100% + var(--side) + ${space[6]});
  max-width: none;
  margin: 0 calc(-1 * ${space[6]}) 0 calc(-1 * var(--side));

  .far {
    fill: ${color.scene.hillMid};
    opacity: ${FAR};
  }

  .near {
    fill: ${color.scene.hillNear};
    opacity: ${NEAR};
  }
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: ${space[4]};
  margin-bottom: ${space[4]};
`;
