import type { ReactNode } from 'react';
import styled from 'styled-components';

import { color, layout, Split, Stack, Text } from '@/design-system';

type PageIntroProps = {
  eyebrow?: ReactNode;
  title: string;
  lead?: string;
  meta?: string;
};

/** Standard page header: eyebrow + headline on the left, lead on the right. */
const PageIntro = ({ eyebrow, title, lead, meta }: PageIntroProps) => {
  return (
    <Header as='header' $ratio={[1.25, 0.75]} $align='end' $gap={12}>
      <Stack $gap={4}>
        {eyebrow && <Text variant='eyebrow'>{eyebrow}</Text>}
        <Title variant='headline'>{title}</Title>
      </Stack>
      {(lead || meta) && (
        <Stack $gap={3}>
          {lead && <Text variant='lead'>{lead}</Text>}
          {meta && <Text variant='small' tone='subtle'>{meta}</Text>}
        </Stack>
      )}
    </Header>
  );
};

export default PageIntro;

const Header = styled(Split)`
  padding-bottom: ${layout.sectionHead};
  border-bottom: 1px solid ${color.border.subtle};
`;

const Title = styled(Text)`
  max-width: 18ch;
`;
