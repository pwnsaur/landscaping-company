import styled from 'styled-components';

import Arrival from '@/components/page/Arrival';
import Words from '@/components/page/Words';
import { media, space, Split, Stack, Text } from '@/design-system';

type PageIntroProps = {
  eyebrow?: string;
  title: string;
  lead?: string;
};

/** Opening of a page: large headline on the left, a short lead on the right. */
const PageIntro = ({ eyebrow, title, lead }: PageIntroProps) => (
  <Split as='header' ratio={[1.35, 0.65]} align='end' stackedGap='next'>
    <Stack gap='close'>
      {eyebrow && (
        <Arrival>
          <Text variant='eyebrow'>{eyebrow}</Text>
        </Arrival>
      )}
      <Text variant='headline' measure>
        <Words effect='arrive'>{title}</Words>
      </Text>
    </Stack>
    {lead && (
      <Aside turn={3}>
        <Text variant='lead'>{lead}</Text>
      </Aside>
    )}
  </Split>
);

export default PageIntro;

/** Beside a title of one line it would reach up into the branch over the page. */
const Aside = styled(Arrival)`
  ${media.up('lg')`
    padding-top: ${space[14]};
  `}
`;
