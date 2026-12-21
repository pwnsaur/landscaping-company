import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import { color, space, Stack, Text, text, TextLink } from '@/design-system';

type TestimonialQuoteProps = {
  quote: string;
  author: string;
  context?: string;
  /** Link to the project the quote is about. */
  projectHref?: string;
  /** `lg` for a single quote on a project page, `md` in a grid. */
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

  return (
    <Figure>
      <Mark aria-hidden='true'>“</Mark>
      <Stack gap={6}>
        <Text as='blockquote' variant={size === 'lg' ? 'title' : 'subheading'} tone='strong' measure>
          {quote}
        </Text>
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
