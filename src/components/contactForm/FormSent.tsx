import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import styled, { keyframes } from 'styled-components';

import { LEAF_PATH } from '@/components/brand/leaf';
import { Button, color, media, motion, space, Stack, Text } from '@/design-system';

/** Takes the form's place once the message is on its way. */
const FormSent = ({ onSendAnother }: { onSendAnother: () => void }) => {
  const t = useTranslations('form');
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The button that was pressed is gone: move on to the answer, which also reads it out.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    titleRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  return (
    <Panel align='center' gap={4}>
      <Leaf viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
        <path d={LEAF_PATH} />
      </Leaf>
      <Title ref={titleRef} variant='heading' as='h3' align='center' tabIndex={-1}>
        {t('sentTitle')}
      </Title>
      <Text tone='muted' align='center'>
        {t('sentText')}
      </Text>
      <Again type='button' variant='secondary' onClick={onSendAnother}>
        {t('sendAnother')}
      </Again>
    </Panel>
  );
};

export default FormSent;

const unfold = keyframes`
  from { scale: 0; }
`;

const Panel = styled(Stack)`
  justify-content: center;
  padding-block: ${space[8]};

  /* About as tall as the form, so the page below stays where it was. */
  ${media.up('md')`
    min-height: 28rem;
  `}
`;

/** Grows out of its stem, like the leaves on the other pages. */
const Leaf = styled.svg`
  width: 3rem;
  height: 3rem;
  fill: ${color.accent.default};
  transform-origin: 85% 85%;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${unfold} ${motion.duration.slower} ${motion.easing.out} backwards;
  }
`;

/** Focused from code only, to be read out; no outline needed. */
const Title = styled(Text)`
  scroll-margin-block: ${space[24]};

  &:focus {
    outline: none;
  }
`;

const Again = styled(Button)`
  margin-top: ${space[4]};
`;
