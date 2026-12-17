import React from 'react';
import styled from 'styled-components';

import { color } from '@/design-system';
import Footer from '@components/Footer';
import Navigation from '@components/navigation/Navigation';

type Props = {
  children: React.ReactNode;
};

const Layout = ({ children }: Props) => {
  return (
    <Shell>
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
