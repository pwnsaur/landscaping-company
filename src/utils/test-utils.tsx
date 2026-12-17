import { render, RenderOptions } from '@testing-library/react';
import { ReactElement } from 'react';

// Design tokens are CSS variables, so components need no provider in tests.
const customRender = (ui: ReactElement, options?: Omit<RenderOptions, 'queries'>) =>
  render(ui, options);

export * from '@testing-library/react';

export { customRender as render };
