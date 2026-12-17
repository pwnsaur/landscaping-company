import Link from 'next/link';
import styled from 'styled-components';

import { ContentContainer } from '@/components/ui/layout/primitives';
import { media } from '@/styles/media';
import { theme } from '@/styles/theme';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <FooterContainer>
      <FooterInner $size='wide'>
        <BrandBlock>
          <BrandTitle>Brasika</BrandTitle>
          <BrandText>
            Ainavu darbi, kur funkcionalitāte un estētika strādā kopā
            ilgtermiņā.
          </BrandText>
        </BrandBlock>

        <LinksColumn aria-label='Kājene'>
          <FooterLink href='/services'>Pakalpojumi</FooterLink>
          <FooterLink href='/projects'>Projekti</FooterLink>
          <FooterLink href='/about'>Par mums</FooterLink>
          <FooterLink href='/contacts'>Kontakti</FooterLink>
        </LinksColumn>
      </FooterInner>

      <BottomBar>
        <FooterBottom $size='wide'>
          <FooterText>© {currentYear} Brasika</FooterText>
        </FooterBottom>
      </BottomBar>
    </FooterContainer>
  );
};

export default Footer;

const FooterContainer = styled.footer`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  margin: 0;
  padding-top: 4rem;
  background: ${theme.gradients.footer};
  z-index: ${theme.zIndex.nav};

  ${media.down('md')`
    padding-top: 3rem;
  `}
`;

const FooterInner = styled(ContentContainer)`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2.5rem;
  padding-bottom: 3.5rem;

  ${media.down('md')`
    flex-direction: column;
    padding-bottom: 2.5rem;
  `}
`;

const BrandBlock = styled.section``;

const BrandTitle = styled.p`
  font-family: ${theme.fonts.display};
  font-size: 2rem;
  font-weight: ${theme.fontWeights.medium};
  letter-spacing: -0.01em;
  color: ${theme.semantic.text.onAccent};
`;

const BrandText = styled.p`
  margin-top: 0.75rem;
  max-width: 34ch;
  line-height: 1.7;
  color: ${theme.colors.textInverseSoft};
`;

const LinksColumn = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
  padding-top: 0.75rem;
`;

const FooterLink = styled(Link)`
  font-size: 0.95rem;
  font-weight: ${theme.fontWeights.bold};
  color: ${theme.colors.textInverse};
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.3em;
  transition: text-decoration-color ${theme.motion.normal} ${theme.motion.easing};

  &:hover {
    text-decoration-color: ${theme.colors.lineOnDarkStrong};
  }
`;

const BottomBar = styled.div`
  width: 100%;
  border-top: 1px solid ${theme.colors.lineOnDarkMuted};
  padding: 1.25rem ${theme.spacing.md} 1.5rem;
`;

const FooterBottom = styled(ContentContainer)``;

const FooterText = styled.p`
  width: 100%;
  color: ${theme.colors.textInverseMuted};
  font-size: 0.85rem;
`;
