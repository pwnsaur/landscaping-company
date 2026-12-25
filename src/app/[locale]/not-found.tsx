import { useTranslations } from 'next-intl';

import Horizon from '@/components/landscape/Horizon';
import { ButtonLink, Container, Page, Stack, Text } from '@/design-system';

const NotFound = () => {
  const t = useTranslations('notFound');

  return (
    <Page>
      <Horizon fill>
        <Container size='content'>
          <Stack align='center' gap='next'>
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
          </Stack>
        </Container>
      </Horizon>
    </Page>
  );
};

export default NotFound;
