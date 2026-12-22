import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import Words from '@/components/page/Words';
import { color, space, Split, Stack, Text, text, TextLink, vars } from '@/design-system';

type TestimonialQuoteProps = {
  quote: string;
  author: string;
  context?: string;
  /** Link to the project the quote is about. */
  projectHref?: string;
  /** `lg` for a single quote in its own section, `md` in a grid. */
  size?: 'md' | 'lg';
};

/** A client's words, set as an editorial pull quote with attribution. */
const TestimonialQuote = ({
  quote,
  author,
  context,
  projectHref,
  size = 'md',
}: TestimonialQuoteProps) => {
  const t = useTranslations('common');

  const attribution = (
    <Stack as='figcaption' gap={1}>
      <Text variant='label' tone='strong'>
        {author}
      </Text>
      {context && (
        <Text variant='small' tone='muted'>
          {context}
        </Text>
      )}
      {projectHref && <Link href={projectHref}>{t('viewProject')}</Link>}
    </Stack>
  );

  if (size === 'lg') {
    return (
      <Split as='figure' ratio={[0.8, 2.2]}>
        <LargeMark aria-hidden='true'>“</LargeMark>
        <Stack gap={8}>
          <LargeQuote as='blockquote' variant='title'>
            <Words effect='light'>{quote}</Words>
          </LargeQuote>
          {attribution}
        </Stack>
      </Split>
    );
  }

  return (
    <Figure>
      <Mark aria-hidden='true'>“</Mark>
      <Stack gap={6}>
        <Text as='blockquote' variant='subheading' measure>
          {quote}
        </Text>
        {attribution}
      </Stack>
    </Figure>
  );
};

export default TestimonialQuote;

const Figure = styled.figure`
  display: flex;
  flex-direction: column;
  gap: ${space[2]};
  height: 100%;
  padding-top: ${space[6]};
  border-top: 1px solid ${color.border.default};
`;

const Mark = styled.span`
  ${text.display}
  height: 0.55em;
  line-height: 1;
  color: ${color.accent.default};
`;

const Link = styled(TextLink)`
  margin-top: ${space[3]};
`;

const LargeQuote = styled(Text)`
  max-width: 32ch;
  text-wrap: pretty;
`;

const LargeMark = styled(Mark)`
  height: 0.4em;
  font-size: calc(${vars.text.display.size} * 1.6);
`;
