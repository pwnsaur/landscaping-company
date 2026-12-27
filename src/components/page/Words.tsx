'use client';

import { type CSSProperties, Fragment, useState } from 'react';
import styled, { keyframes } from 'styled-components';

import { arrive, color, followScroll } from '@/design-system';
import { isReturningVisit } from '@/utils/pageChange/pageReturn';

type WordsProps = {
  children: string;
  /**
   * `arrive`: the words settle one after another when the page opens (page titles).
   * `light`: they light up one after another as the text comes up the screen (statements).
   */
  effect: 'arrive' | 'light';
};

/** How long after the word before it a word sets off: near enough that both move together. */
const NEXT_WORD_MS = 45;

/** A line of text whose words appear in the order they are read. For the text inside a `Text`. */
const Words = ({ children, effect }: WordsProps) => {
  const [isSettled] = useState(isReturningVisit);
  // Non-breaking spaces stay, so words that belong together move together.
  const words = children.split(' ');

  if (effect === 'light') {
    return (
      <Lit style={{ '--words': words.length } as CSSProperties}>
        {words.map((word, index) => (
          <Fragment key={index}>
            <LitWord style={{ '--word': index } as CSSProperties}>{word}</LitWord>{' '}
          </Fragment>
        ))}
      </Lit>
    );
  }

  return words.map((word, index) => (
    <Fragment key={index}>
      <Word $arrives={!isSettled} style={{ animationDelay: `${index * NEXT_WORD_MS}ms` }}>
        {word}
      </Word>{' '}
    </Fragment>
  ));
};

export default Words;

const Word = styled.span<{ $arrives: boolean }>`
  display: inline-block;
  ${({ $arrives }) => $arrives && arrive}
`;

const lightUp = keyframes`
  from { color: ${color.text.subtle}; }
`;

const Lit = styled.span`
  display: block;
  view-timeline: --statement block;
`;

/** The first word lights up low on the screen, but clear of the thumb, the last before the text reaches the middle. */
const LitWord = styled.span`
  ${followScroll(
    lightUp,
    '--statement',
    'cover calc(20% + 24% * var(--word) / var(--words)) cover calc(28% + 24% * var(--word) / var(--words))'
  )}
`;
