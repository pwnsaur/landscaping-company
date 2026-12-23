'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import styled from 'styled-components';

import {
  color,
  Container,
  hover,
  leaf,
  space,
  Stack,
  Text,
  text,
  TextLink,
  transition,
  visuallyHidden,
} from '@/design-system';

export type Voice = {
  id: string;
  quote: string;
  author: string;
  context?: string;
  projectHref?: string;
};

/**
 * What clients say, one voice at a time. The names above are who can be heard: press one and
 * that person speaks. Nothing changes on its own.
 */
const Voices = ({ voices }: { voices: Voice[] }) => {
  const t = useTranslations('home');
  const common = useTranslations('common');
  const [speaking, setSpeaking] = useState(voices[0]?.id);

  return (
    <Container as='section' size='content'>
      <Stack gap={6} align='center'>
        <Text variant='eyebrow' as='h2'>
          {t('testimonialsTitle')}
        </Text>
        {voices.length > 1 && (
          <Names role='group' aria-label={t('testimonialsTitle')}>
            {voices.map(({ id, author }) => (
              <Name key={id} type='button' aria-pressed={id === speaking} onClick={() => setSpeaking(id)}>
                {author}
              </Name>
            ))}
          </Names>
        )}
        <Clearing aria-live='polite'>
          {voices.map(({ id, quote, author, context, projectHref }) => (
            <Speech key={id} $speaks={id === speaking} inert={id !== speaking}>
              <Quote as='blockquote' variant='heading' align='center'>
                {quote}
              </Quote>
              <figcaption>
                <Stack gap={3} align='center'>
                  <Text variant='small' tone='muted' align='center'>
                    {voices.length > 1 && context ? (
                      <>
                        <Hidden>{author}, </Hidden>
                        {context}
                      </>
                    ) : (
                      [author, context].filter(Boolean).join(' · ')
                    )}
                  </Text>
                  {projectHref && <TextLink href={projectHref}>{common('viewProject')}</TextLink>}
                </Stack>
              </figcaption>
            </Speech>
          ))}
        </Clearing>
      </Stack>
    </Container>
  );
};

export default Voices;

/** All voices share one place, as tall as the longest, so nothing below moves. */
const Clearing = styled.div`
  display: grid;
  align-items: start;
`;

/** The name above already says who it is; screen readers hear it with the words. */
const Hidden = styled.span`
  ${visuallyHidden}
`;

const Speech = styled.figure<{ $speaks: boolean }>`
  grid-area: 1 / 1;
  display: grid;
  gap: ${space[6]};
  justify-items: center;
  opacity: ${({ $speaks }) => ($speaks ? 1 : 0)};
  visibility: ${({ $speaks }) => ($speaks ? 'visible' : 'hidden')};
  translate: 0 ${({ $speaks }) => ($speaks ? '0' : space[2])};
  ${transition(['opacity', 'translate', 'visibility'], 'slower', 'out')}
`;

const Quote = styled(Text)`
  max-width: 36ch;
  text-wrap: balance;
`;

const Names = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 ${space[4]};
`;

/** A leaf opens beside whoever is speaking. */
const Name = styled.button`
  ${text.label}
  display: inline-flex;
  align-items: center;
  gap: ${space[2]};
  min-height: 2.75rem;
  padding: 0 ${space[2]};
  color: ${color.text.muted};
  ${transition('color', 'slow')}

  &::before {
    ${leaf}
    scale: 0.45;
    opacity: 0.5;
    ${transition(['scale', 'opacity'], 'slower', 'out')}
  }

  &[aria-pressed='true'] {
    color: ${color.text.strong};

    &::before {
      scale: 1;
      opacity: 1;
    }
  }

  ${hover`
    color: ${color.text.strong};
  `}
`;
