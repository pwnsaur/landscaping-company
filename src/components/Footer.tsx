import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import Meadow from '@/components/meadow/Meadow';
import DirectLink from '@/components/page/DirectLink';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import {
  color,
  Container,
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
import { phoneHref } from '@/lib/siteSettings';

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
  const { phone, email, serviceArea } = useSiteSettings();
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
    <FooterShell ref={footerRef}>
      <Edge scene='footer' />
      <Container>
        <Ground>
          <Stack gap={5}>
            <Logo size='lg' />
            <Text variant='subheading' as='p' tone='muted'>
              {t('tagline')}
            </Text>
          </Stack>

          <Ways>
            {phone && (
              <li>
                <DirectLink href={phoneHref(phone)}>{phone}</DirectLink>
              </li>
            )}
            {email && (
              <li>
                <DirectLink href={`mailto:${email}`}>{email}</DirectLink>
              </li>
            )}
            {serviceArea && (
              <Text as='li' variant='small' tone='muted'>
                {serviceArea}
              </Text>
            )}
          </Ways>

          <nav aria-label={nav('footer')}>
            <Links>
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <FooterLink href={link.href}>{nav(link.label)}</FooterLink>
                </li>
              ))}
            </Links>
          </nav>

          <Text variant='small' tone='muted'>
            {t('copyright', { year: currentYear })}
          </Text>
        </Ground>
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

/**
 * Who we are and how to reach us, room, then the way on and the small print. No labels and no lines:
 * the room between says what belongs together. The lower right corner stays free for the button that
 * leads back up.
 */
const Ground = styled.div`
  display: grid;
  gap: ${space[10]} ${space[12]};

  ${media.up('md')`
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: ${space[16]};
    align-items: start;
  `}
`;

const Ways = styled.ul`
  display: grid;
  justify-items: start;
  gap: ${space[4]};
`;

/** One row; two even columns on phones. */
const Links = styled.ul`
  display: flex;
  gap: ${space[8]};

  ${media.down('sm')`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${space[5]} ${space[4]};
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
