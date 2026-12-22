import styled from 'styled-components';

import { color, hover, icon, media, space, text, transition } from '@/design-system';
import { Link } from '@/i18n/navigation';

type LinkListProps = {
  links: { id: string; label: string; href: string }[];
  className?: string;
};

/** Ruled list of page links with an arrow that moves on hover. */
const LinkList = ({ links, className }: LinkListProps) => (
  <List className={className}>
    {links.map(({ id, label, href }) => (
      <li key={id}>
        <Row href={href}>{label}</Row>
      </li>
    ))}
  </List>
);

export default LinkList;

const List = styled.ul`
  border-top: 1px solid ${color.border.subtle};
`;

const Row = styled(Link)`
  ${text.subheading}
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${space[4]};
  padding: ${space[4]} 0;
  border-bottom: 1px solid ${color.border.subtle};
  color: ${color.text.strong};
  ${transition('color')}

  &::after {
    ${icon('arrowRight')}
    width: 0.8em;
    height: 0.8em;
    color: ${color.text.link};
    opacity: 0.45;
    ${transition(['opacity', 'translate'], 'slow', 'out')}
  }

  ${hover`
    color: ${color.text.link};
  `}

  ${media.canHover`
    &:hover::after {
      opacity: 1;
      translate: -0.35em 0;
    }
  `}
`;
