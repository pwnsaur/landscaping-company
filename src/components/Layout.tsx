import { useTranslations } from 'next-intl';
import React from 'react';
import styled from 'styled-components';

import BackToTop from '@/components/BackToTop';
import BesideBar from '@/components/BesideBar';
import Breeze from '@/components/Breeze';
import Footer from '@/components/Footer';
import Navigation from '@/components/navigation/Navigation';
import SamePageLinkScroll from '@/components/SamePageLinkScroll';
import { color, radius, space, text, z } from '@/design-system';

type Props = {
  children: React.ReactNode;
};

const Layout = ({ children }: Props) => {
  const t = useTranslations('common');

  return (
    <Shell>
      <BesideBar />
      <Breeze />
      <SamePageLinkScroll />
      <SkipLink href='#main'>{t('skipToContent')}</SkipLink>
      <Navigation />
      <Content>{children}</Content>
      <Footer />
      <BackToTop />
    </Shell>
  );
};

export default Layout;

const Shell = styled.div`
  position: relative;
  /* Keeps what is drawn behind the page (z.behind) between this background and the page. */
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
