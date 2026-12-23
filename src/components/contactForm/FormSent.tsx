import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import styled from 'styled-components';

import { Button, distance, media, space, Stack, Text } from '@/design-system';

/** Takes the form's place once the message is on its way, beside the plant that has come into flower. */
const FormSent = ({ onSendAnother }: { onSendAnother: () => void }) => {
  const t = useTranslations('form');
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The button that was pressed is gone: move on to the answer, which also reads it out.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    titleRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  return (
    <Panel gap='close'>
      <Title ref={titleRef} variant='heading' as='h3' tabIndex={-1}>
        {t('sentTitle')}
      </Title>
      <Text tone='muted'>
        {t('sentText')}
      </Text>
      <Again type='button' variant='secondary' onClick={onSendAnother}>
        {t('sendAnother')}
      </Again>
    </Panel>
  );
};

export default FormSent;

const Panel = styled(Stack)`
  justify-content: center;
  align-items: flex-start;
  padding-block: ${space[8]};

  ${media.down('md')`
    align-items: center;
    text-align: center;
  `}

  /* About as tall as the form, so the page below stays where it was. */
  ${media.up('md')`
    min-height: 40rem;
  `}
`;

/** Focused from code only, to be read out; no outline needed. */
const Title = styled(Text)`
  scroll-margin-block: ${space[24]};

  /* The flower stands above the words here and should come into view with them. */
  ${media.down('md')`
    scroll-margin-top: calc(3.5 * ${space[24]});
  `}

  &:focus {
    outline: none;
  }
`;

const Again = styled(Button)`
  margin-top: ${distance.close};
`;
