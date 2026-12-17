import { ButtonLink, Container, Reveal, Rule, Stack, Text } from '@/design-system';

type ClosingCtaProps = {
  title: string;
  text: string;
  href: string;
  label: string;
};

/** The single closing call to action at the end of a page. */
const ClosingCta = ({ title, text, href, label }: ClosingCtaProps) => {
  return (
    <Container $size='narrow'>
      <Reveal>
        <Stack as='section' $align='center' $gap={6}>
          <Rule />
          <Text variant='title' align='center'>
            {title}
          </Text>
          <Text variant='lead' align='center' measure>
            {text}
          </Text>
          <ButtonLink href={href} $variant='primary'>
            {label}
          </ButtonLink>
        </Stack>
      </Reveal>
    </Container>
  );
};

export default ClosingCta;
