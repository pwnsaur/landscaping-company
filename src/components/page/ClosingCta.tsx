import styled from 'styled-components';

import Horizon from '@/components/landscape/Horizon';
import CallUs from '@/components/page/CallUs';
import { ButtonLink, Container, Reveal, space, Stack, Text } from '@/design-system';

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
        <Stack align='center' gap={6}>
          <Headline variant='headline' as='h2' align='center'>
            {title}
          </Headline>
          <Text variant='lead' tone='primary' align='center' measure>
            {text}
          </Text>
          <Ways data-invite>
            <ButtonLink href={href} variant='invite'>
              {label}
            </ButtonLink>
            <CallUs />
          </Ways>
        </Stack>
      </Reveal>
    </Container>
  </Horizon>
);

export default ClosingCta;

/** Write or call, side by side; under each other where they don't fit. */
const Ways = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: ${space[4]} ${space[7]};
`;

/** Wider than the headline measure, so a question stays on two lines in every language. */
const Headline = styled(Text)`
  max-width: 24ch;
`;
