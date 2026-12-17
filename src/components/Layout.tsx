import React from 'react';
import styled from 'styled-components';

import { color, focusRing, radius, space, text, z } from '@/design-system';
import Footer from '@components/Footer';
import Navigation from '@components/navigation/Navigation';

type Props = {
  children: React.ReactNode;
};

const Layout = ({ children }: Props) => {
  return (
    <Shell>
      <SkipLink href='#main'>Pāriet uz saturu</SkipLink>
      <Navigation />
      <Content>{children}</Content>
      <Footer />
    </Shell>
  );
};

export default Layout;

const Shell = styled.div`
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
  z-index: ${z.toast};
  padding: ${space[3]} ${space[5]};
  border-radius: ${radius.pill};
  background: ${color.action.primary};
  color: ${color.action.onPrimary};
  transform: translateY(-200%);
  ${focusRing}

  &:focus {
    transform: none;
  }
`;
