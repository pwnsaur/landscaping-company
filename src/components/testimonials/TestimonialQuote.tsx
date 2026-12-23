import styled from 'styled-components';

import Words from '@/components/page/Words';
import { distance, media, space, Split, Stack, Text, vars } from '@/design-system';

type TestimonialQuoteProps = {
  /** With the quotation marks of its language. */
  quote: string;
  author: string;
  context?: string;
};

/**
 * A client's words beside the garden they are about, on the page like the rest of its story and in
 * the same size: who says it in the margin, what they say in the column of the text.
 */
const TestimonialQuote = ({ quote, author, context }: TestimonialQuoteProps) => (
  <Figure as='figure' ratio={[0.8, 2.2]}>
    <Quote as='blockquote' variant='voice'>
      <Words effect='light'>{quote}</Words>
    </Quote>
    <Author as='figcaption' gap='same'>
      <Text variant='label' tone='strong'>
        {author}
      </Text>
      {context && (
        <Text variant='small' tone='muted'>
          {context}
        </Text>
      )}
    </Author>
  </Figure>
);

export default TestimonialQuote;

/** On small screens the name follows the words, as it is read out. */
const Figure = styled(Split)`
  ${media.down('lg')`
    gap: ${distance.close};
  `}
`;

const Author = styled(Stack)`
  ${media.up('lg')`
    order: -1;
    padding-top: ${space[1]};
  `}
`;

const Quote = styled(Text)`
  max-width: ${vars.text.voice.measure};
  text-wrap: pretty;
`;
