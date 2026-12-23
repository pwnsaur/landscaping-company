import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import ContactDetails from '@/components/ContactDetails';
import Meadow from '@/components/meadow/Meadow';
import {
  color,
  Container,
  Divider,
  hover,
  media,
  space,
  Stack,
  Text,
  text,
  theme,
  transition,
} from '@/design-system';
import { Link } from '@/i18n/navigation';

const FOOTER_LINKS = [
  { href: '/services', label: 'services' },
  { href: '/projects', label: 'projects' },
  { href: '/about', label: 'about' },
  { href: '/contacts', label: 'contacts' },
] as const;

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const footerRef = useRef<HTMLElement>(null);

  // What lies below the end of the page is dark while the footer is in view (GlobalStyles). Not a
  // CSS scroll animation: iPhones before iOS 26 don't have those.
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer || typeof IntersectionObserver === 'undefined') return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => {
      root.toggleAttribute('data-ground', Boolean(entry?.isIntersecting));
    });
    observer.observe(footer);
    return () => {
      observer.disconnect();
      root.removeAttribute('data-ground');
    };
  }, []);

  return (
    <FooterShell ref={footerRef} data-invite>
      <Edge scene='footer' />
      <Container>
        <Stack gap={10}>
          <Columns>
            <Stack gap={3}>
              <Logo size='lg' />
              <Text tone='muted' measure>
                {t('tagline')}
              </Text>
            </Stack>

            <Contacts>
              <ContactDetails fields={['phone', 'email', 'serviceArea', 'social']} />
            </Contacts>

            <Nav aria-label={nav('footer')}>
              <Links>
                {FOOTER_LINKS.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href}>{nav(link.label)}</FooterLink>
                  </li>
                ))}
              </Links>
            </Nav>
          </Columns>

          <Stack gap={5}>
            <Divider />
            <Text variant='small'>{t('copyright', { year: currentYear })}</Text>
          </Stack>
        </Stack>
      </Container>
    </FooterShell>
  );
};

export default Footer;

const FooterShell = styled.footer`
  position: relative;
  width: 100%;
  padding: ${space[16]} 0 ${space[8]};
  ${theme.inverse}
  background: ${color.gradient.deep};
`;

/** Every page ends in a low meadow growing out of the footer. */
const Edge = styled(Meadow)`
  position: absolute;
  bottom: calc(100% - 1px);
  left: 0;
  height: clamp(5.5rem, 11vw, 9rem);
`;

const Contacts = styled.div`
  ${media.down('sm')`
    dl {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: ${space[6]} ${space[4]};
    }

    /* A value that wraps must not push its neighbour down. */
    dl > * {
      align-content: start;
    }
  `}
`;

const Nav = styled.nav``;

/** One row; two even columns on phones, lined up with the contact details above. */
const Links = styled.ul`
  display: flex;
  gap: ${space[8]};

  ${media.down('sm')`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${space[5]} ${space[4]};
  `}
`;

/** The tagline gives way, so a longer language never pushes the links to a second row. */
const Columns = styled.div`
  display: grid;
  gap: ${space[10]};

  ${media.up('sm')`
    grid-template-columns: minmax(0, 1fr) auto;

    ${Contacts} {
      grid-row: span 2;
    }

    ${Nav} {
      grid-column: 1;
      align-self: end;
    }
  `}

  ${media.up('lg')`
    grid-template-columns: minmax(0, 1fr) auto auto;
    column-gap: ${space[16]};

    ${Contacts} {
      grid-row: auto;
    }

    ${Nav} {
      grid-column: auto;
      align-self: start;
    }
  `}
`;

const FooterLink = styled(Link)`
  ${text.label}
  color: ${color.text.primary};
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.3em;
  ${transition('text-decoration-color')}

  ${hover`
    text-decoration-color: ${color.border.strong};
  `}
`;
