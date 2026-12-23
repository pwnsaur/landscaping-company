import type { ReactNode } from 'react';
import styled from 'styled-components';

import { distance, Text, vars } from '@/design-system';

export type Fact = { label: string; value: ReactNode };

/** Short label/value pairs (project facts, contact details) as a definition list. */
const FactList = ({ facts }: { facts: Fact[] }) => {
  if (facts.length === 0) return null;

  return (
    <List>
      {facts.map((fact) => (
        <Row key={fact.label}>
          <Text as='dt' variant='eyebrow' tone='subtle'>
            {fact.label}
          </Text>
          <dd>{fact.value}</dd>
        </Row>
      ))}
    </List>
  );
};

export default FactList;

const List = styled.dl`
  display: grid;
  gap: ${distance.close};
`;

const Row = styled.div`
  display: grid;
  gap: ${distance.same};

  /* Links are set in the tighter label style; on the text's line height both kinds of value line up. */
  dd a {
    line-height: ${vars.text.body.lineHeight};
  }
`;
