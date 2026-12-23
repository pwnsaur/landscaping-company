import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import type { ReactNode } from 'react';

import type messages from './messages/lv.json';

type Messages = typeof messages;

/** What the frame around every page says in the browser: header, menu, footer. */
export const FRAME_TEXTS = ['common', 'nav', 'footer', 'contactDetails', 'error'] as const satisfies readonly (keyof Messages)[];

type TextsProps = {
  /** The namespaces this page's client components read, besides those of the frame. */
  of?: readonly (keyof Messages)[];
  children: ReactNode;
};

/**
 * Sends texts to the browser. Server components have them anyway; only client components need them
 * there, so every page names what it uses instead of carrying the texts of the whole site.
 * `architecture.test.ts` fails when a page forgets one.
 */
const Texts = async ({ of = [], children }: TextsProps) => {
  const all = await getMessages();
  const own = Object.fromEntries([...FRAME_TEXTS, ...of].map((name) => [name, all[name]])) as Partial<Messages>;

  return <NextIntlClientProvider messages={own}>{children}</NextIntlClientProvider>;
};

export default Texts;
