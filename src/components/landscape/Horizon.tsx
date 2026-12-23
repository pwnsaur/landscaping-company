import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';

import { layout, z } from '@/design-system';

import Dusk from './Dusk';

type HorizonProps = {
  children: ReactNode;
  /** Take up the rest of the screen (pages with little else on them). */
  fill?: boolean;
};

/**
 * The end of a page: its last words in an evening sky, with the sun going down behind the
 * hills and the footer's meadow in front. The home page opens in the morning; every page
 * closes at dusk. Must be the last child of `Page` (it covers the page's bottom padding).
 */
const Horizon = ({ children, fill = false }: HorizonProps) => (
  <Section $fill={fill}>
    <Dusk />
    <Content>{children}</Content>
  </Section>
);

export default Horizon;

const Section = styled.section<{ $fill: boolean }>`
  view-timeline: --dusk block;
  position: relative;
  isolation: isolate;
  width: 100%;
  margin-bottom: calc(-1 * ${layout.pageBottom});
  padding-bottom: ${layout.horizon};
  ${({ $fill }) =>
    $fill &&
    css`
      flex: 1;
    `}
`;

const Content = styled.div`
  position: relative;
  z-index: ${z.raised};
`;
