import { ButtonLink, Container, Page, Stack, Text } from '@/design-system';

const NotFound = () => {
  return (
    <Page>
      <Container $size='narrow'>
        <Stack $align='center' $gap={6}>
          <Text variant='eyebrow'>Kļūda 404</Text>
          <Text variant='headline' align='center'>
            Šī lapa netika atrasta
          </Text>
          <Text variant='lead' align='center' measure>
            Iespējams, saite ir novecojusi vai lapa ir pārvietota.
          </Text>
          <ButtonLink href='/' $variant='secondary'>
            Uz sākumu
          </ButtonLink>
        </Stack>
      </Container>
    </Page>
  );
};

export default NotFound;
