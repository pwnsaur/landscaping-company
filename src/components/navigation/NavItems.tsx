import { useTranslations } from 'next-intl';
import { MouseEvent } from 'react';
import styled, { css } from 'styled-components';

import { arrive, color, drawnLine, drawnLineShown, hover, lineStop, radius, space, text, transition, travellingLine } from '@/design-system';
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

/** What the rest of the site leads up to: outlined in the header, so it is found from anywhere. */
const MAIN_ACTION = '/contacts';

const isActivePath = (currentPath: string, href: string) => {
  if (href === '/') {
    return currentPath === '/';
  }

  return currentPath.startsWith(href);
};

const NavItems = ({ currentPath, isMobile, arrives = false, onItemClick }: NavItemsProps) => {
  const t = useTranslations('nav');

  return (
    <List
      $mobile={isMobile}
      // The main action is filled instead: there the line goes in under it and disappears.
      $hasLine={links.some(({ href }) => href !== MAIN_ACTION && isActivePath(currentPath, href))}
    >
      {links.map((link, index) => {
        const isActive = isActivePath(currentPath, link.href);

        return (
          <Item key={link.href} $arrives={arrives} style={arrives ? { animationDelay: `${index * 55}ms` } : undefined}>
            <StyledLink
              href={link.href}
              $active={isActive}
              $mobile={isMobile}
              $isAction={link.href === MAIN_ACTION}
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

const List = styled.ul<{ $mobile?: boolean; $hasLine: boolean }>`
  display: flex;
  flex-direction: ${({ $mobile }) => ($mobile ? 'column' : 'row')};
  align-items: ${({ $mobile }) => ($mobile ? 'stretch' : 'center')};
  gap: ${({ $mobile }) => ($mobile ? space[0] : space[1])};

  ${({ $mobile, $hasLine }) =>
    !$mobile &&
    css`
      --line-x: ${space[3]};
      --line-y: ${space[2]};
      ${travellingLine}

      &::after {
        opacity: ${$hasLine ? 1 : 0};
      }
    `}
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
  ${({ $active }) => ($active ? lineStop : hover`${drawnLineShown}`)}
`;

/** The header's quiet button. On its own page it is filled in a little instead of underlined. */
const actionLink = css<{ $active: boolean }>`
  ${text.label}
  justify-content: center;
  min-height: 2.5rem;
  margin-inline: ${space[2]};
  padding: ${space[2]} ${space[4]};
  border: 1px solid ${color.border.strong};
  border-radius: ${radius.pill};
  ${transition(['color', 'background-color', 'border-color'])}
  ${({ $active }) => $active && css`background: ${color.action.selected}; anchor-name: --line-stop;`}

  ${hover`
    border-color: ${color.text.link};
    background: ${color.action.ghostHover};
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

const StyledLink = styled(Link)<{ $active: boolean; $mobile?: boolean; $isAction: boolean }>`
  display: flex;
  align-items: center;
  white-space: nowrap;
  color: ${({ $active, $isAction }) => ($active || $isAction ? color.text.link : color.text.strong)};
  ${({ $mobile, $isAction }) => ($mobile ? mobileLink : $isAction ? actionLink : desktopLink)}

  ${hover`
    color: ${color.text.link};
  `}
`;
