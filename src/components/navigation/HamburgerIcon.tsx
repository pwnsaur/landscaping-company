import { useTranslations } from 'next-intl';

import { Icon, IconButton } from '@/design-system';

interface HamburgerIconProps {
  isOpen: boolean;
  onClick: () => void;
}

/** Opens the mobile menu. The drawer has its own close button. */
const HamburgerIcon = ({ isOpen, onClick }: HamburgerIconProps) => {
  const t = useTranslations('nav');

  return (
    <IconButton
      variant='ghost'
      onClick={onClick}
      aria-label={t('openMenu')}
      aria-expanded={isOpen}
      aria-controls='mobile-nav'
    >
      <Icon name='menu' />
    </IconButton>
  );
};

export default HamburgerIcon;
