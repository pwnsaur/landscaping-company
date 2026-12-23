import type { Document } from '@contentful/rich-text-types';
import styled from 'styled-components';

import { color, leaf, media, space, Text, text, unfoldInView } from '@/design-system';

import RichText from './RichText';

type ProseProps = {
  document?: Document;
  /** On wide screens the opening words stand on the left and the rest on the right. */
  isSplit?: boolean;
};

/** Long text from Contentful: the first paragraph opens in the serif, every point in a list has a leaf. */
const Prose = ({ document, isSplit = false }: ProseProps) => (
  <Article as='article' variant='prose' $isSplit={isSplit}>
    <RichText document={document} />
  </Article>
);

export default Prose;

const Article = styled(Text)<{ $isSplit: boolean }>`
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

  li {
    padding: ${space[2]} 0;
  }

  ul > li {
    position: relative;
    padding-left: ${space[8]};

    &::before {
      ${leaf}
      ${unfoldInView}
      position: absolute;
      top: calc(${space[2]} + 0.4em);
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

  ${({ $isSplit }) =>
    $isSplit &&
    media.up('lg')`
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: ${space[16]};
      align-items: start;

      > * {
        grid-column: 2;
      }

      > p:first-child {
        grid-column: 1;
        grid-row: 1 / span 12;
      }

      > p:first-child + * {
        margin-top: 0;
      }
    `}
`;
