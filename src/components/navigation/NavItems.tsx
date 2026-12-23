import { useTranslations } from 'next-intl';
import { MouseEvent } from 'react';
import styled, { css } from 'styled-components';

import { arrive, buttonStyles, color, drawnLine, drawnLineShown, hover, lineRow, lineStop, radius, space, text, transition, TravellingLine } from '@/design-system';
import { Link } from '@/i18n/navigation';

type NavItemsProps = {
  currentPath: string;
  isMobile?: boolean;
  /** The page has a contact button of its own in view: the one here is only outlined. */
  isQuiet?: boolean;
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

/** What the rest of the site leads up to: a button in the menu, so it is found from anywhere. */
const MAIN_ACTION = '/contacts';

const isActivePath = (currentPath: string, href: string) => {
  if (href === '/') {
    return currentPath === '/';
  }

  return currentPath.startsWith(href);
};

const NavItems = ({ currentPath, isMobile, isQuiet = false, arrives = false, onItemClick }: NavItemsProps) => {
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
              $isAction={link.href === MAIN_ACTION}
              $isQuiet={isQuiet}
              onClick={onItemClick}
              aria-current={isActive ? 'page' : undefined}
            >
              {t(link.label)}
            </StyledLink>
          </Item>
        );
      })}
      {!isMobile && (
        <TravellingLine
          as='li'
          // The main action is filled instead: there the line goes in under it and disappears.
          $isShown={links.some(({ href }) => href !== MAIN_ACTION && isActivePath(currentPath, href))}
        />
      )}
    </List>
  );
};

export default NavItems;

const List = styled.ul<{ $mobile?: boolean }>`
  display: flex;
  flex-direction: ${({ $mobile }) => ($mobile ? 'column' : 'row')};
  align-items: ${({ $mobile }) => ($mobile ? 'stretch' : 'center')};
  gap: ${({ $mobile }) => ($mobile ? space[0] : space[1])};

  ${({ $mobile }) =>
    !$mobile &&
    css`
      --line-x: ${space[3]};
      --line-y: ${space[2]};
      ${lineRow}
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

/** Filled like every way to get in touch; on its own page, and beside another one, only outlined. */
const actionLink = css<{ $active: boolean; $isQuiet: boolean }>`
  ${text.label}
  justify-content: center;
  min-height: 2.75rem;
  margin-inline: ${space[2]};
  padding: ${space[2]} ${space[5]};
  border: 1px solid ${color.action.invite};
  border-radius: ${radius.pill};
  ${transition(['color', 'background-color', 'border-color'], 'slow')}
  ${({ $active, $isQuiet }) =>
    $active || $isQuiet
      ? css`
          color: ${color.action.invite};

          ${hover`
            background: ${color.action.ghostHover};
          `}
        `
      : css`
          background: ${color.action.invite};
          color: ${color.action.onInvite};

          ${hover`
            border-color: ${color.action.inviteHover};
            background: ${color.action.inviteHover};
          `}
        `}
  ${({ $active }) => $active && css`anchor-name: --line-stop;`}
`;

/** Below the pages in the phone menu. */
const mobileActionLink = css`
  ${buttonStyles}
  width: 100%;
  margin-top: ${space[7]};

  && {
    border-color: ${color.action.invite};
    background: ${color.action.invite};
    color: ${color.action.onInvite};
  }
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

const StyledLink = styled(Link)<{ $active: boolean; $mobile?: boolean; $isAction: boolean; $isQuiet: boolean }>`
  display: flex;
  align-items: center;
  white-space: nowrap;
  color: ${({ $active }) => ($active ? color.text.link : color.text.strong)};
  ${({ $mobile, $isAction }) => ($isAction ? ($mobile ? mobileActionLink : actionLink) : $mobile ? mobileLink : desktopLink)}

  ${({ $isAction }) => !$isAction && hover`color: ${color.text.link};`}
`;
