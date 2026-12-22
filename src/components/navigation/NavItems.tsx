import { useTranslations } from 'next-intl';
import { MouseEvent } from 'react';
import styled, { css } from 'styled-components';

import { arrive, color, drawnLine, drawnLineShown, hover, radius, space, text, transition } from '@/design-system';
import { Link } from '@/i18n/navigation';

type NavItemsProps = {
  currentPath: string;
  isMobile?: boolean;
  /** The links settle one after another (the phone menu sliding in). */
  arrives?: boolean;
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

const NavItems = ({ currentPath, isMobile, arrives = false, onItemClick }: NavItemsProps) => {
  const t = useTranslations('nav');

  return (
    <List $mobile={isMobile}>
      {links.map((link, index) => {
        const isActive = isActivePath(currentPath, link.href);

        return (
          <Item key={link.href} $arrives={arrives} style={arrives ? { animationDelay: `${index * 55}ms` } : undefined}>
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

const Item = styled.li<{ $arrives: boolean }>`
  display: flex;
  ${({ $arrives }) => $arrives && arrive}
`;

const desktopLink = css<{ $active: boolean }>`
  ${text.label}
  justify-content: center;
  min-height: 2.5rem;
  padding: ${space[2]} ${space[3]};
  border-radius: ${radius.sm};
  ${drawnLine}
  ${({ $active }) => $active && drawnLineShown}

  ${hover`
    ${drawnLineShown}
  `}
`;

const mobileLink = css<{ $active: boolean }>`
  ${text.heading}
  width: 100%;
  padding: ${space[3]} 0;
  border-bottom: 1px solid ${color.border.subtle};
  ${transition('color')}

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
  ${({ $mobile }) => ($mobile ? mobileLink : desktopLink)}

  ${hover`
    color: ${color.text.link};
  `}
`;
