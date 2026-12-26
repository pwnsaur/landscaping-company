import { useTranslations } from 'next-intl';
import React, { type MouseEvent } from 'react';
import styled from 'styled-components';

import BackToTop from '@/components/BackToTop';
import BesideBar from '@/components/BesideBar';
import Breeze from '@/components/Breeze';
import Footer from '@/components/Footer';
import Navigation from '@/components/navigation/Navigation';
import SamePageLinkScroll from '@/components/SamePageLinkScroll';
import { color, radius, SHELL_ID, space, text, z } from '@/design-system';

type Props = {
  children: React.ReactNode;
  /** The year it is in Latvia, for the footer. */
  year: number;
};

/**
 * Without the browser's own jump: that adds a step to the history that Next.js knows nothing about,
 * and Back from the next page would show the address of this one with the other one's content.
 */
const skipToContent = (event: MouseEvent) => {
  const main = document.getElementById('main');
  if (!main) return;
  event.preventDefault();
  main.scrollIntoView();
  main.focus({ preventScroll: true });
};

const Layout = ({ children, year }: Props) => {
  const t = useTranslations('common');

  return (
    <Shell id={SHELL_ID}>
      <BesideBar />
      <Breeze />
      <SamePageLinkScroll />
      <SkipLink href='#main' onClick={skipToContent}>{t('skipToContent')}</SkipLink>
      <Navigation />
      <Content>{children}</Content>
      <Footer year={year} />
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
