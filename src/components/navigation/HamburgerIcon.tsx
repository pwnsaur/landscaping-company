import styled, { css } from 'styled-components';

import { IconButton, transition } from '@/design-system';

interface HamburgerIconProps {
  isOpen: boolean;
  onClick: () => void;
}

const HamburgerIcon = ({ isOpen, onClick }: HamburgerIconProps) => (
  <StyledHamburgerIcon
    $variant='outline'
    onClick={onClick}
    $open={isOpen}
    aria-label={isOpen ? 'Aizvērt navigāciju' : 'Atvērt navigāciju'}
    aria-expanded={isOpen}
    aria-controls='mobile-nav'
  >
    <span></span>
    <span></span>
    <span></span>
    <span></span>
  </StyledHamburgerIcon>
);

export default HamburgerIcon;

const StyledHamburgerIcon = styled(IconButton)<{ $open: boolean }>`
  visibility: ${({ $open }) => ($open ? 'hidden' : 'visible')};

  span {
    position: absolute;
    left: calc(50% - 0.625rem);
    width: 1.25rem;
    height: 2px;
    border-radius: 2px;
    background: currentColor;
    ${transition(['transform', 'top', 'width'])}

    &:nth-child(1) {
      top: calc(50% - 0.4rem - 1px);
    }

    &:nth-child(2),
    &:nth-child(3) {
      top: calc(50% - 1px);
    }

    &:nth-child(4) {
      top: calc(50% + 0.4rem - 1px);
    }
  }

  ${({ $open }) =>
    $open &&
    css`
      span:nth-child(1),
      span:nth-child(4) {
        top: calc(50% - 1px);
        width: 0;
      }

      span:nth-child(2) {
        transform: rotate(45deg);
      }

      span:nth-child(3) {
        transform: rotate(-45deg);
      }
    `}
`;
