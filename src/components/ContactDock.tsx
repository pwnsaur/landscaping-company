import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import styled from 'styled-components';

import { ButtonLink, layout, media, Portal, shadow, space, transition, z } from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { contactsAbout } from '@/lib/contactTopic';
import { isRestoringPage } from '@/utils/pageReturn';

/** Appears once this much of a screen is behind the visitor. */
const SHOW_AFTER_SCREENS = 0.6;

const isInView = (element: Element) => {
  const { top, bottom, height } = element.getBoundingClientRect();
  return height > 0 && bottom > 0 && top < window.innerHeight;
};

/**
 * On phones, where the header's contact button is inside the menu: the same button in reach of the
 * thumb. It steps aside while the page shows a way to get in touch of its own (`data-invite`).
 */
const ContactDock = () => {
  const t = useTranslations('common');
  const pathname = usePathname();
  const [isShown, setIsShown] = useState(false);
  const isContactPage = pathname === '/contacts';
  const subject = /^\/(?:projects|services)\/([^/]+)$/.exec(pathname)?.[1];

  useEffect(() => {
    if (isContactPage) return;

    const measure = () =>
      setIsShown(
        window.scrollY > window.innerHeight * SHOW_AFTER_SCREENS &&
          ![...document.querySelectorAll('[data-invite]')].some(isInView)
      );
    const update = () => {
      if (isRestoringPage()) flushSync(measure);
      else measure();
    };

    // Not `update`: React can't flush while it is still mounting this.
    measure();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [isContactPage, pathname]);

  return (
    <Portal>
      <Floating
        href={subject ? contactsAbout(subject) : '/contacts'}
        variant='invite'
        $isShown={isShown && !isContactPage}
      >
        {t('contactUs')}
      </Floating>
    </Portal>
  );
};

export default ContactDock;

const Floating = styled(ButtonLink)<{ $isShown: boolean }>`
  position: fixed;
  bottom: ${space[4]};
  left: ${layout.gutter};
  z-index: ${z.nav};
  box-shadow: ${shadow.md};
  opacity: ${({ $isShown }) => ($isShown ? 1 : 0)};
  translate: 0 ${({ $isShown }) => ($isShown ? '0' : space[3])};
  /* Hidden also means out of the tab order. */
  visibility: ${({ $isShown }) => ($isShown ? 'visible' : 'hidden')};
  ${transition(['opacity', 'translate', 'visibility', 'scale'], 'slow', 'out')}

  /* Doubled class: has to win over the button's own display. */
  ${media.up('lg')`
    && {
      display: none;
    }
  `}
`;
