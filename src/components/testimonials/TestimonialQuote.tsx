import styled from 'styled-components';

import Words from '@/components/page/Words';
import { color, Split, Stack, Text, text, vars } from '@/design-system';

type TestimonialQuoteProps = {
  quote: string;
  author: string;
  context?: string;
};

/** A client's words in a section of their own, set as an editorial pull quote with attribution. */
const TestimonialQuote = ({ quote, author, context }: TestimonialQuoteProps) => (
  <Split as='figure' ratio={[0.8, 2.2]}>
    <Mark aria-hidden='true'>“</Mark>
    <Stack gap={8}>
      <Quote as='blockquote' variant='title'>
        <Words effect='light'>{quote}</Words>
      </Quote>
      <Stack as='figcaption' gap={1}>
        <Text variant='label' tone='strong'>
          {author}
        </Text>
        {context && (
          <Text variant='small' tone='muted'>
            {context}
          </Text>
        )}
      </Stack>
    </Stack>
  </Split>
);

export default TestimonialQuote;

const Mark = styled.span`
  ${text.display}
  height: 0.4em;
  font-size: calc(${vars.text.display.size} * 1.6);
  line-height: 1;
  color: ${color.accent.default};
`;

const Quote = styled(Text)`
  max-width: 32ch;
  text-wrap: pretty;
`;
