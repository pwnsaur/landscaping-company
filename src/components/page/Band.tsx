import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';

import { color, layout, space, theme, tokens } from '@/design-system';

type BandProps = {
  children: ReactNode;
  /** Hill line below. Leave out when something else leads on to the page. */
  crestBottom?: boolean;
  className?: string;
};

/** Dark full-width section with a soft hill line where it gives way to the page. */
const Band = ({ children, crestBottom = true, className }: BandProps) => (
  <Section $crestBottom={crestBottom} className={className}>
    {children}
    {crestBottom && (
      <Crest viewBox='0 0 1440 90' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
        <path d='M0 91V52C240 8 520 2 820 30S1280 82 1440 34V91Z' />
      </Crest>
    )}
  </Section>
);

export default Band;

const Section = styled.section<{ $crestBottom: boolean }>`
  ${theme.inverse}
  position: relative;
  width: 100%;
  padding: ${layout.section} 0 calc(${layout.section} + ${space[12]});
  background: ${color.bg.canvas};

  ${({ $crestBottom }) =>
    !$crestBottom &&
    css`
      padding-bottom: 0;
    `}
`;

/** Filled with the light page colour (the token's own value: the variable is dark in here). */
const Crest = styled.svg`
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: clamp(2.5rem, 6vw, 5.5rem);
  max-width: none;
  fill: ${tokens.color.bg.canvas};
`;
