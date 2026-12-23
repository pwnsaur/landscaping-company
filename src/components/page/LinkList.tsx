import styled from 'styled-components';

import { color, drawnLine, drawnLineShown, media, onward, onwardShown, space, text } from '@/design-system';
import { Link } from '@/i18n/navigation';

type LinkListProps = {
  links: { id: string; label: string; href: string }[];
  className?: string;
};

/** Ruled list of page links, each with a handle. */
const LinkList = ({ links, className }: LinkListProps) => (
  <List className={className}>
    {links.map(({ id, label, href }) => (
      <li key={id}>
        <Row href={href}>
          <Label>{label}</Label>
        </Row>
      </li>
    ))}
  </List>
);

export default LinkList;

const List = styled.ul`
  border-top: 1px solid ${color.border.subtle};
`;

const Label = styled.span`
  ${drawnLine}
`;

const Row = styled(Link)`
  ${text.subheading}
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};
  padding: ${space[3]} 0;
  border-bottom: 1px solid ${color.border.subtle};
  color: ${color.text.link};

  &::after {
    ${onward}
  }

  &:active::after {
    ${onwardShown}
  }

  ${media.canHover`
    &:hover ${Label} {
      ${drawnLineShown}
    }

    &:hover::after {
      ${onwardShown}
    }
  `}
`;
