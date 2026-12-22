import { Container, Surface, Text } from '@/design-system';

/** Shown instead of a list that has nothing in it yet. */
const EmptyState = ({ children }: { children: string }) => (
  <Container size='narrow'>
    <Surface>
      <Text align='center'>{children}</Text>
    </Surface>
  </Container>
);

export default EmptyState;
