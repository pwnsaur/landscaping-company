import { useTranslations } from 'next-intl';
import React, { ErrorInfo } from 'react';
import styled from 'styled-components';

import { Button, space, Stack, Text } from '@/design-system';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);

    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error({ error, errorInfo });
  }

  override render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }

    return this.props.children;
  }
}

/** Function component so it can use translations (class components can't use hooks). */
export const ErrorFallback = () => {
  const t = useTranslations('error');

  return (
    <Fallback align='center' gap='close'>
      <Text variant='heading' as='h1' align='center'>
        {t('title')}
      </Text>
      <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
        {t('retry')}
      </Button>
    </Fallback>
  );
};

export default ErrorBoundary;

const Fallback = styled(Stack)`
  justify-content: center;
  min-height: 50vh;
  padding: ${space[8]};
`;
