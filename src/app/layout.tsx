import React from 'react';
import type { Metadata } from 'next';
import QueryProvider from '@/components/providers/QueryProvider';
import VisitCounter from '@/components/providers/VisitCounter';
import { DOCUMENT } from '@/styles/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { template: '%s · Lineup', default: 'Lineup' },
  description: 'Know the XI. Guess the Squad.',
};

type Props = LayoutProps<'/'>;

// Set by Vercel at build time, where the counter runs
const isOnVercel = process.env.VERCEL === '1';

const RootLayout = ({ children }: Props) => {
  return (
    <html lang="en" className={DOCUMENT}>
      <body className="min-h-full flex flex-col">
        <QueryProvider>{children}</QueryProvider>
        {isOnVercel ? <VisitCounter /> : null}
      </body>
    </html>
  );
};

export default RootLayout;
