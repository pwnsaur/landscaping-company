import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import { media, space, Stack, Text } from '@/design-system';

import SeasonTree from './SeasonTree';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

/** A year in the garden: one tree in its four seasons, and what we do in each. */
const Seasons = () => {
  const t = useTranslations('seasons');

  return (
    <Stack gap={12}>
      <Text variant='title' measure>
        {t('title')}
      </Text>
      <Year>
        {SEASONS.map((season) => (
          <Quarter key={season}>
            <SeasonTree season={season} />
            <Stack gap={2}>
              <Text variant='subheading' as='h3'>
                {t(`${season}.name`)}
              </Text>
              <Text tone='muted'>{t(`${season}.text`)}</Text>
            </Stack>
          </Quarter>
        ))}
      </Year>
    </Stack>
  );
};

export default Seasons;

const Year = styled.ol`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: ${space[8]};

  ${media.down('lg')`
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: ${space[12]};
  `}

  ${media.down('sm')`
    column-gap: ${space[5]};
    row-gap: ${space[10]};
  `}
`;

const Quarter = styled.li`
  display: grid;
  gap: ${space[5]};
  align-content: start;
`;
