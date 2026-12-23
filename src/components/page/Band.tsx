import type { ReactNode } from 'react';
import styled from 'styled-components';

import { color, layout, theme, tokens } from '@/design-system';
import { besideBar } from '@/lib/besideBar';

/** Dark full-width section. It has no edge below: `Daybreak` leads on from it to the light page. */
const Band = ({ children }: { children: ReactNode }) => (
  <Section {...besideBar([{ at: 0, colour: tokens.color.scene.ground }])}>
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
