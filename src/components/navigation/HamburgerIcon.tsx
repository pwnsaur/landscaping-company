import { Icon, IconButton } from '@/design-system';

interface HamburgerIconProps {
  isOpen: boolean;
  onClick: () => void;
}

/** Opens the mobile menu. The drawer has its own close button. */
const HamburgerIcon = ({ isOpen, onClick }: HamburgerIconProps) => (
  <IconButton
    onClick={onClick}
    aria-label='Atvērt navigāciju'
    aria-expanded={isOpen}
    aria-controls='mobile-nav'
  >
    <Icon name='menu' />
  </IconButton>
);

export default HamburgerIcon;
