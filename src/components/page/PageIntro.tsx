import Arrival from '@/components/page/Arrival';
import Words from '@/components/page/Words';
import { Split, Stack, Text } from '@/design-system';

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
      <Arrival turn={3}>
        <Text variant='lead'>{lead}</Text>
      </Arrival>
    )}
  </Split>
);

export default PageIntro;
