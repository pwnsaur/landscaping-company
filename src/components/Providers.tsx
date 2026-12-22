'use client';

import { GlobalStyles } from '@/design-system';
import StyledComponentsRegistry from '@/lib/StyledComponentsRegistry';

type Props = {
  children: React.ReactNode;
};

const Providers = ({ children }: Props) => {
  return (
    <StyledComponentsRegistry>
      <GlobalStyles />
      {children}
    </StyledComponentsRegistry>
  );
};

export default Providers;
