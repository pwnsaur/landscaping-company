import { useTranslations } from 'next-intl';
import { MouseEvent } from 'react';
import styled, { css } from 'styled-components';

import { color, hover, radius, space, text, transition } from '@/design-system';
import { Link } from '@/i18n/navigation';

type NavItemsProps = {
  currentPath: string;
  isMobile?: boolean;
  onItemClick?: (event: MouseEvent<HTMLElement>) => void;
};

const links = [
  { href: '/', label: 'home' },
  { href: '/services', label: 'services' },
  { href: '/projects', label: 'projects' },
  { href: '/about', label: 'about' },
  { href: '/contacts', label: 'contacts' },
] as const;

const isActivePath = (currentPath: string, href: string) => {
  if (href === '/') {
    return currentPath === '/';
  }

  return currentPath.startsWith(href);
};

const NavItems = ({ currentPath, isMobile, onItemClick }: NavItemsProps) => {
  const t = useTranslations('nav');

  return (
    <List $mobile={isMobile}>
      {links.map((link) => {
        const isActive = isActivePath(currentPath, link.href);

        return (
          <Item key={link.href}>
            <StyledLink
              href={link.href}
              $active={isActive}
              $mobile={isMobile}
              onClick={onItemClick}
              aria-current={isActive ? 'page' : undefined}
            >
              {t(link.label)}
            </StyledLink>
          </Item>
        );
      })}
    </List>
  );
};

export default NavItems;

const List = styled.ul<{ $mobile?: boolean }>`
  display: flex;
  flex-direction: ${({ $mobile }) => ($mobile ? 'column' : 'row')};
  align-items: ${({ $mobile }) => ($mobile ? 'stretch' : 'center')};
  gap: ${({ $mobile }) => ($mobile ? space[0] : space[1])};
`;

const Item = styled.li`
  display: flex;
`;

const desktopLink = css<{ $active: boolean }>`
  ${text.label}
  justify-content: center;
  min-height: 2.5rem;
  padding: ${space[2]} ${space[3]};
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border-radius: ${radius.pill};
  border: 1px solid ${({ $active }) => ($active ? color.border.default : 'transparent')};
  background: ${({ $active }) => ($active ? color.action.selected : 'transparent')};

  ${hover`
    border-color: ${color.border.default};
    background: ${color.action.ghostHover};
  `}
`;

const mobileLink = css<{ $active: boolean }>`
  ${text.heading}
  width: 100%;
  padding: ${space[3]} ${space[2]};
  border-bottom: 1px solid ${color.border.subtle};

  &::after {
    content: '';
    width: 0.45rem;
    height: 0.45rem;
    margin-left: auto;
    border-radius: ${radius.pill};
    background: ${({ $active }) => ($active ? color.accent.default : 'transparent')};
  }
`;

const StyledLink = styled(Link)<{ $active: boolean; $mobile?: boolean }>`
  display: flex;
  align-items: center;
  white-space: nowrap;
  color: ${({ $active }) => ($active ? color.text.link : color.text.strong)};
  ${transition(['color', 'background-color', 'border-color'])}
  ${({ $mobile }) => ($mobile ? mobileLink : desktopLink)}

  ${hover`
    color: ${color.text.link};
  `}
`;
