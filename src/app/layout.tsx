import React from 'react';
import type { Metadata } from 'next';
import QueryProvider from '@/components/providers/QueryProvider';
import VisitCounter from '@/components/providers/VisitCounter';
import { isHiddenFromSearch, siteUrl, TAGLINE } from '@/lib/site';
import { DOCUMENT } from '@/styles/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { template: '%s · Lineup', default: 'Lineup' },
  description: TAGLINE,
  metadataBase: siteUrl(process.env.NEXT_PUBLIC_SITE_HOST),
  // Title and text come from each page's own
  openGraph: { type: 'website', siteName: 'Lineup' },
  twitter: { card: 'summary_large_image' },
  ...(isHiddenFromSearch(process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT) && {
    robots: { index: false, follow: false },
  }),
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
