import type { ReactNode } from 'react';
import styled from 'styled-components';

import Ground from '@/components/Ground';
import { color, layout, theme } from '@/design-system';

/** Dark full-width section. It has no edge below: `Daybreak` leads on from it to the light page. */
const Band = ({ children }: { children: ReactNode }) => (
  <Section>
    <Ground />
    {children}
  </Section>
);

export default Band;

const Section = styled.section`
  ${theme.inverse}
  position: relative;
  width: 100%;
  padding-top: ${layout.section};
  background: ${color.bg.canvas};
`;
