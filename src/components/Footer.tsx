import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import Logo from '@/components/brand/Logo';
import ContactDetails from '@/components/ContactDetails';
import Meadow from '@/components/meadow/Meadow';
import {
  color,
  Container,
  Divider,
  hover,
  Inline,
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

  return (
    <FooterShell>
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

            <ContactDetails fields={['phone', 'email', 'serviceArea', 'social']} />

            <nav aria-label={nav('footer')}>
              <Inline as='ul' gap={8}>
                {FOOTER_LINKS.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href}>{nav(link.label)}</FooterLink>
                  </li>
                ))}
              </Inline>
            </nav>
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

/** The tagline gives way, so a longer language never pushes the links to a second row. */
const Columns = styled.div`
  display: grid;
  gap: ${space[10]};

  ${media.up('sm')`
    grid-template-columns: minmax(0, 1fr) auto;
  `}

  ${media.up('lg')`
    grid-template-columns: minmax(0, 1fr) auto auto;
    column-gap: ${space[16]};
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
