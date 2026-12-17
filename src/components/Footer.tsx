import Link from 'next/link';
import styled from 'styled-components';

import {
  color,
  Container,
  Divider,
  focusRing,
  Inline,
  space,
  Stack,
  Text,
  text,
  transition,
} from '@/design-system';

const FOOTER_LINKS = [
  { href: '/services', label: 'Pakalpojumi' },
  { href: '/projects', label: 'Projekti' },
  { href: '/about', label: 'Par mums' },
  { href: '/contacts', label: 'Kontakti' },
];

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <FooterShell>
      <Container>
        <Stack $gap={10}>
          <Inline $justify='between' $align='start' $gap={10}>
            <Stack $gap={3}>
              <Text variant='title' as='p' tone='inverse'>
                Brasika
              </Text>
              <Text tone='inverseMuted' measure>
                Ainavu darbi, kur funkcionalitāte un estētika strādā kopā
                ilgtermiņā.
              </Text>
            </Stack>

            <nav aria-label='Kājene'>
              <Inline as='ul' $gap={8}>
                {FOOTER_LINKS.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href}>{link.label}</FooterLink>
                  </li>
                ))}
              </Inline>
            </nav>
          </Inline>

          <Stack $gap={5}>
            <Divider $tone='inverse' />
            <Text variant='small' tone='inverseMuted'>
              © {currentYear} Brasika
            </Text>
          </Stack>
        </Stack>
      </Container>
    </FooterShell>
  );
};

export default Footer;

const FooterShell = styled.footer`
  width: 100%;
  padding: ${space[16]} 0 ${space[8]};
  background: ${color.gradient.inverse};
`;

const FooterLink = styled(Link)`
  ${text.label}
  color: ${color.text.inverse};
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.3em;
  ${transition(['text-decoration-color'])}
  ${focusRing}

  &:hover {
    text-decoration-color: ${color.border.inverseStrong};
  }
`;
