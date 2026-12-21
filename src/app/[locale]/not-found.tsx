import { useTranslations } from 'next-intl';

import { ButtonLink, Container, Page, Stack, Text } from '@/design-system';

const NotFound = () => {
  const t = useTranslations('notFound');

  return (
    <Page>
      <Container size='narrow'>
        <Stack align='center' gap={6}>
          <Text variant='eyebrow'>{t('eyebrow')}</Text>
          <Text variant='headline' align='center'>
            {t('title')}
          </Text>
          <Text variant='lead' align='center' measure>
            {t('lead')}
          </Text>
          <ButtonLink href='/' variant='secondary'>
            {t('home')}
          </ButtonLink>
        </Stack>
      </Container>
    </Page>
  );
};

export default NotFound;
