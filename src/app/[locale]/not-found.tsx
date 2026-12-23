import { useTranslations } from 'next-intl';
import styled from 'styled-components';

import Horizon from '@/components/landscape/Horizon';
import { ButtonLink, Container, media, Page, space, Stack, Text } from '@/design-system';

const NotFound = () => {
  const t = useTranslations('notFound');

  return (
    <Page>
      <Horizon fill>
        <Container size='content'>
          <Words align='center' gap='next'>
            <Stack align='center'>
              <Text variant='eyebrow'>{t('eyebrow')}</Text>
              <Text variant='headline' align='center' measure>
                {t('title')}
              </Text>
            </Stack>
            <Text variant='lead' tone='primary' align='center' measure>
              {t('lead')}
            </Text>
            <ButtonLink href='/'>{t('home')}</ButtonLink>
            <Text variant='small' tone='primary' align='center'>
              {t('hint')}
            </Text>
          </Words>
        </Container>
      </Horizon>
    </Page>
  );
};

export default NotFound;

/** Centred, so on phones the first line would run into the branch over the page. */
const Words = styled(Stack)`
  ${media.down('md')`
    padding-top: ${space[10]};
  `}
`;
