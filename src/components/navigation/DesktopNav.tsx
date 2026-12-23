import styled from 'styled-components';

import NavItems from '@/components/navigation/NavItems';
import { media } from '@/design-system';

type DesktopNavProps = {
  currentPath: string;
  isQuiet?: boolean;
};

const DesktopNav = ({ currentPath, isQuiet }: DesktopNavProps) => {
  return (
    <StyledDesktopNav>
      <NavItems currentPath={currentPath} isQuiet={isQuiet} />
    </StyledDesktopNav>
  );
};

export default DesktopNav;

const StyledDesktopNav = styled.nav`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex: 1;

  ${media.down('lg')`
    display: none;
  `}
`;
