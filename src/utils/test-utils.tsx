import { act, render, RenderOptions } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ReactElement, ReactNode } from 'react';

import messages from '@/i18n/messages/lv.json';

/** Components render in Latvian, as on the live site's default language. */
const Providers = ({ children }: { children: ReactNode }) => (
  <NextIntlClientProvider locale='lv' messages={messages} timeZone='Europe/Riga'>
    {children}
  </NextIntlClientProvider>
);

// Design tokens are CSS variables, so components need no theme provider in tests.
const customRender = (ui: ReactElement, options?: Omit<RenderOptions, 'queries'>) =>
  render(ui, { wrapper: Providers, ...options });

/** The visitor scrolls to `top`. jsdom can't. */
export const scrollPageTo = (top: number) =>
  act(() => {
    Object.defineProperty(window, 'scrollY', { value: top, configurable: true, writable: true });
    window.dispatchEvent(new Event('scroll'));
  });

export * from '@testing-library/react';

export { customRender as render };
