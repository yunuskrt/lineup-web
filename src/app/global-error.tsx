'use client';

import React from 'react';
import ErrorView, { ERROR_TITLE } from '@/components/shell/ErrorView';
import { SITE_CONTAINER } from '@/styles/classes';
import { DOCUMENT } from '@/styles/fonts';
import './globals.css';

type Props = { error: Error };

// Replaces the root layout, so it brings its own document
const GlobalError = ({ error }: Props) => {
  return (
    <html lang="en" className={DOCUMENT}>
      <body className="flex min-h-full flex-col">
        <title>{`${ERROR_TITLE} · Lineup`}</title>
        <main className={`${SITE_CONTAINER} flex flex-1 flex-col py-12`}>
          <ErrorView error={error} />
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
