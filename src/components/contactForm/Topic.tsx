import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import { color, Icon, IconButton, leaf, space, text, unfoldNow } from '@/design-system';

type TopicProps = {
  title: string;
  onForget: () => void;
};

/** What the message is about, when the visitor comes from a project or a service. */
const Topic = ({ title, onForget }: TopicProps) => {
  const t = useTranslations('form');

  return (
    <Line>
      <span>{t('about', { title })}</span>
      <IconButton type='button' variant='ghost' size='sm' aria-label={t('forgetTopic')} onClick={onForget}>
        <Icon name='close' />
      </IconButton>
    </Line>
  );
};

export default Topic;

const Line = styled.div`
  ${text.label}
  display: flex;
  align-items: center;
  gap: ${space[2]};
  color: ${color.text.strong};

  &::before {
    ${leaf}
    ${unfoldNow}
    flex-shrink: 0;
  }
`;
