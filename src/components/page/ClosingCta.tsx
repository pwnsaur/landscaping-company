import styled from 'styled-components';

import Horizon from '@/components/landscape/Horizon';
import { ButtonLink, Container, Reveal, Stack, Text } from '@/design-system';

type ClosingCtaProps = {
  title: string;
  text: string;
  href: string;
  label: string;
};

/** The single call to action that closes a page, set in the evening sky. Last child of `Page`. */
const ClosingCta = ({ title, text, href, label }: ClosingCtaProps) => (
  <Horizon>
    <Container size='content'>
      <Reveal>
        <Stack align='center' gap='next'>
          <Headline variant='headline' as='h2' align='center'>
            {title}
          </Headline>
          <Text variant='lead' tone='primary' align='center' measure>
            {text}
          </Text>
          <ButtonLink href={href}>{label}</ButtonLink>
        </Stack>
      </Reveal>
    </Container>
  </Horizon>
);

export default ClosingCta;

/** Wider than the headline measure, so a question stays on two lines in every language. */
const Headline = styled(Text)`
  max-width: 24ch;
`;
