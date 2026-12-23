import { useTranslations } from 'next-intl';
import React from 'react';
import styled from 'styled-components';

import BackToTop from '@/components/BackToTop';
import Breeze from '@/components/Breeze';
import ContactDock from '@/components/ContactDock';
import Footer from '@/components/Footer';
import Branch from '@/components/landscape/Branch';
import type { Season } from '@/components/landscape/growBranch';
import Navigation from '@/components/navigation/Navigation';
import SamePageLinkScroll from '@/components/SamePageLinkScroll';
import { color, radius, space, text, z } from '@/design-system';

type Props = {
  /** Outside right now: what the branch at the top of the page wears. */
  season: Season;
  children: React.ReactNode;
};

const Layout = ({ season, children }: Props) => {
  const t = useTranslations('common');

  return (
    <Shell>
      <Branch season={season} />
      <Breeze />
      <SamePageLinkScroll />
      <SkipLink href='#main'>{t('skipToContent')}</SkipLink>
      <Navigation />
      <Content>{children}</Content>
      <Footer />
      <ContactDock />
      <BackToTop />
    </Shell>
  );
};

export default Layout;

const Shell = styled.div`
  position: relative;
  /* Keeps Branch between this background and the page. */
  isolation: isolate;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: ${color.bg.canvas};
`;

const Content = styled.div`
  display: flex;
  flex: 1;
  width: 100%;
`;

/** First focusable element: lets keyboard users jump past the navigation. */
const SkipLink = styled.a`
  ${text.label}
  position: absolute;
  top: ${space[2]};
  left: ${space[2]};
  z-index: ${z.skipLink};
  padding: ${space[3]} ${space[5]};
  border-radius: ${radius.pill};
  background: ${color.action.primary};
  color: ${color.action.onPrimary};
  transform: translateY(-200%);

  &:focus {
    transform: none;
  }
`;
