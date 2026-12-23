import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';

import { color, layout, space, theme, tokens } from '@/design-system';

type BandProps = {
  children: ReactNode;
  /** Hill line where the page above gives way to the band. Leave out when a picture sits on it. */
  crestTop?: boolean;
  /** Hill line below. Leave out when something else leads on to the page. */
  crestBottom?: boolean;
  className?: string;
};

/** Dark full-width section with soft hill lines for edges. */
const Band = ({ children, crestTop = false, crestBottom = true, className }: BandProps) => (
  <Section $crestTop={crestTop} $crestBottom={crestBottom} className={className}>
    {crestTop && (
      <Crest $edge='top' viewBox='0 0 1440 90' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
        <path d='M0 -1V36C200 80 470 88 770 58S1230 4 1440 50V-1Z' />
      </Crest>
    )}
    {children}
    {crestBottom && (
      <Crest $edge='bottom' viewBox='0 0 1440 90' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
      <path d='M0 91V52C240 8 520 2 820 30S1280 82 1440 34V91Z' />
      </Crest>
    )}
  </Section>
);

export default Band;

const Section = styled.section<{ $crestTop: boolean; $crestBottom: boolean }>`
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

  ${({ $crestTop }) =>
    $crestTop &&
    css`
      padding-top: calc(${layout.section} + ${space[12]});
    `}
`;

/** Filled with the light page colour (the token's own value: the variable is dark in here). */
const Crest = styled.svg<{ $edge: 'top' | 'bottom' }>`
  position: absolute;
  ${({ $edge }) => $edge}: -1px;
  left: 0;
  width: 100%;
  height: clamp(2.5rem, 6vw, 5.5rem);
  max-width: none;
  fill: ${tokens.color.bg.canvas};
`;
