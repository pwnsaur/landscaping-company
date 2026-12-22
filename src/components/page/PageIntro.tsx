import { Split, Stack, Text } from '@/design-system';

type PageIntroProps = {
  eyebrow?: string;
  title: string;
  lead?: string;
};

/** Opening of a page: large headline on the left, a short lead on the right. */
const PageIntro = ({ eyebrow, title, lead }: PageIntroProps) => (
  <Split as='header' ratio={[1.35, 0.65]} align='end' gap={12}>
    <Stack gap={5}>
      {eyebrow && <Text variant='eyebrow'>{eyebrow}</Text>}
      <Text variant='headline' measure>
        {title}
      </Text>
    </Stack>
    {lead && <Text variant='lead'>{lead}</Text>}
  </Split>
);

export default PageIntro;
