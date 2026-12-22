import type { Document } from '@contentful/rich-text-types';
import styled from 'styled-components';

import { color, leaf, space, Text, text, unfoldInView } from '@/design-system';

import RichText from './RichText';

/** Long text from Contentful: the first paragraph opens in the serif, lists are ruled lines with a leaf each. */
const Prose = ({ document }: { document?: Document }) => (
  <Article as='article' variant='prose'>
    <RichText document={document} />
  </Article>
);

export default Prose;

const Article = styled(Text)`
  > * + * {
    margin-top: ${space[5]};
  }

  > p {
    max-width: 62ch;
  }

  > p:first-child {
    ${text.heading}
    max-width: 38ch;
    color: ${color.text.strong};
  }

  h2,
  h3 {
    ${text.subheading}
    margin-top: ${space[12]};
  }

  ul,
  ol {
    border-bottom: 1px solid ${color.border.subtle};
  }

  li {
    padding: ${space[3]} 0;
    border-top: 1px solid ${color.border.subtle};
  }

  ul > li {
    position: relative;
    padding-left: ${space[8]};

    &::before {
      ${leaf}
      ${unfoldInView}
      position: absolute;
      top: calc(${space[3]} + 0.4em);
      left: 0;
    }
  }

  ol {
    padding-left: ${space[5]};
    list-style: decimal;
  }

  ul + p,
  ol + p {
    margin-top: ${space[8]};
  }

  b,
  strong {
    color: ${color.text.strong};
  }

  a {
    color: ${color.text.link};
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
`;
