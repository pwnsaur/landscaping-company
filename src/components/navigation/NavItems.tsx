import { useTranslations } from 'next-intl';
import { MouseEvent } from 'react';
import styled, { css, keyframes } from 'styled-components';

import { color, drawnLine, drawnLineShown, hover, leaf, lineRow, lineStop, motion, radius, space, text, transition, TravellingLine } from '@/design-system';
import { Link } from '@/i18n/navigation';

type NavItemsProps = {
  currentPath: string;
  isMobile?: boolean;
  /** The links settle one after another, from the ground up (the phone menu sliding in). */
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
    <List $mobile={isMobile} $grows={arrives}>
      {links.map((link, index) => {
        const isActive = isActivePath(currentPath, link.href);

        return (
          <Item key={link.href} $arrives={arrives} style={arrives ? { animationDelay: `${(links.length - 1 - index) * 55}ms` } : undefined}>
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

const growUp = keyframes`
  from { transform: scaleY(0); }
`;

/** The phone menu is a plant: its stem grows up out of the hills below it as the menu opens. */
const stem = css<{ $grows: boolean }>`
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: ${space[4]};
    /* Down into the hills, unless something else stands below (MobileNav). */
    bottom: var(--stem-foot, calc(-1 * ${space[14]}));
    left: 1.25rem;
    width: 1px;
    background: linear-gradient(transparent, ${color.border.strong} 25%);
    transform-origin: bottom;
    ${({ $grows }) =>
      $grows &&
      css`
        animation: ${growUp} ${motion.duration.growth} ${motion.easing.out} backwards;
      `}
  }
`;

const List = styled.ul<{ $mobile?: boolean; $grows: boolean }>`
  display: flex;
  flex-direction: ${({ $mobile }) => ($mobile ? 'column' : 'row')};
  align-items: ${({ $mobile }) => ($mobile ? 'stretch' : 'center')};
  gap: ${({ $mobile }) => ($mobile ? space[0] : space[1])};

  ${({ $mobile }) =>
    $mobile
      ? stem
      : css`
          --line-x: ${space[3]};
          --line-y: ${space[2]};
          ${lineRow}
        `}
`;

const openUp = keyframes`
  from { opacity: 0.3; translate: 0 0.75rem; }
`;

/** Quicker off the mark than the words of a page (`arrive`): the menu slides in meanwhile, and a finger is waiting. */
const Item = styled.li<{ $arrives: boolean }>`
  display: flex;
  ${({ $arrives }) =>
    $arrives &&
    css`
      @media (prefers-reduced-motion: no-preference) {
        animation: ${openUp} ${motion.duration.growth} ${motion.easing.out} backwards;
      }
    `}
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

/** A bud on the stem for every page, open on the page you are on and under your finger. */
const mobileLink = css<{ $active: boolean }>`
  ${text.heading}
  position: relative;
  width: 100%;
  padding: ${space[3]} 0 ${space[3]} ${space[12]};
  /* iPhones take the finger away from the menu when it rests on a link, to show a preview of the page. */
  -webkit-touch-callout: none;
  ${transition('color')}

  &::before {
    ${leaf}
    position: absolute;
    top: calc(50% - 1.2rem);
    left: 0;
    width: 1.5rem;
    height: 1.5rem;
    scale: ${({ $active }) => ($active ? 1 : 0.4)};
    opacity: ${({ $active }) => ($active ? 1 : 0.5)};
    ${transition(['scale', 'opacity'], 'slow', 'out')}
  }

  &:active::before {
    scale: 1;
    opacity: 1;
  }
`;

const StyledLink = styled(Link)<{ $active: boolean; $mobile?: boolean; $isAction: boolean }>`
  display: flex;
  align-items: center;
  white-space: nowrap;
  color: ${({ $active, $isAction, $mobile }) => ($active || ($isAction && !$mobile) ? color.text.link : color.text.strong)};
  ${({ $mobile, $isAction }) => ($mobile ? mobileLink : $isAction ? actionLink : desktopLink)}

  ${hover`
    color: ${color.text.link};
  `}
`;
