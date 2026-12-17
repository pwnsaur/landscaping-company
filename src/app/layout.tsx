import type { Metadata } from 'next';
import { Newsreader, Nunito } from 'next/font/google';

import AppShell from '@/components/AppShell';
import Providers from '@/components/Providers';

const nunito = Nunito({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-sans',
});

const newsreader = Newsreader({
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--font-display',
});

type Props = {
  children: React.ReactNode;
};

export const metadata: Metadata = {
  title: {
    default: 'Brasika',
    template: 'Brasika | %s',
  },
  description: 'Brasika — ainavu darbu uzņēmums. Projektēšana, ierīkošana un kopšana.',
};

const RootLayout = ({ children }: Props) => {
  return (
    <html lang='lv' className={`${nunito.variable} ${newsreader.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
