import styled from 'styled-components';

import { color, space, Text, TextLink } from '@/design-system';

type AlsoLinksProps = {
  label: string;
  links: { id: string; label: string; href: string }[];
};

/** Related pages in one quiet line: a few words and the links after them. */
const AlsoLinks = ({ label, links }: AlsoLinksProps) =>
  links.length > 0 && (
    <Line as='nav' aria-label={label}>
      <Text as='span' tone='muted'>
        {label}
      </Text>
      {links.map(({ id, label: name, href }) => (
        <TextLink key={id} href={href} arrow='none'>
          {name}
        </TextLink>
      ))}
    </Line>
  );

export default AlsoLinks;

const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: ${space[3]} ${space[6]};
  color: ${color.text.muted};
`;
