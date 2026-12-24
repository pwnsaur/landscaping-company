import type { Document } from '@contentful/rich-text-types';
import styled from 'styled-components';

import { color, distance, leaf, media, space, Text, text, unfoldOnce, vars } from '@/design-system';

import RichText from './RichText';
import Unfolding from './Unfolding';

type ProseProps = {
  document?: Document;
  /** On wide screens the opening words stand on the left and the rest on the right. */
  isSplit?: boolean;
};

/** Long text from Contentful: the first paragraph opens in the serif, every point in a list has a leaf. */
const Prose = ({ document, isSplit = false }: ProseProps) => (
  <Unfolding>
    <Article as='article' variant='body' $isSplit={isSplit}>
      <RichText document={document} />
    </Article>
  </Unfolding>
);

export default Prose;

const Article = styled(Text)<{ $isSplit: boolean }>`
  > * + * {
    margin-top: ${distance.close};
  }

  > p {
    max-width: ${vars.text.body.measure};
  }

  > p:first-child {
    ${text.voice}
    max-width: ${vars.text.voice.measure};
    color: ${color.text.strong};
  }

  > p:first-child + *,
  > ul + p,
  > ol + p {
    margin-top: ${distance.next};
  }

  && > h2,
  && > h3 {
    ${text.subheading}
    margin-top: ${distance.apart};
  }

  li + li {
    margin-top: ${distance.close};
  }

  ul > li {
    position: relative;
    padding-left: ${space[8]};

    &::before {
      ${leaf}
      ${unfoldOnce()}
      position: absolute;
      top: 0.4em;
      left: 0;
    }
  }

  ol {
    padding-left: ${space[5]};
    list-style: decimal;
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
      column-gap: ${distance.apart};
      align-items: start;

      > * {
        grid-column: 2;
      }

      > p:first-child {
        grid-column: 1;
        grid-row: 1 / span 12;
      }

      && > p:first-child + * {
        margin-top: 0;
      }
    `}
`;
