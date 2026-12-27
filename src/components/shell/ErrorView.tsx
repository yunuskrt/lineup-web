'use client';

import React, { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import StateNotice from '@/components/shell/StateNotice';
import { reportError } from '@/lib/observability/reporter';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/styles/classes';

export const ERROR_TITLE = 'Something went wrong';

type Props = {
  // None in the dev preview
  error?: Error;
  hint?: string;
};

// Full loads: they also fix a page left open over a deploy
const ErrorView = ({ error, hint }: Props) => {
  useEffect(() => {
    if (error) reportError('Page', error);
  }, [error]);

  return (
    <StateNotice
      tone="error"
      icon={TriangleAlert}
      title={ERROR_TITLE}
      titleLevel={1}
      message={["It's our fault, not yours.", hint].filter(Boolean).join(' ')}
    >
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={PRIMARY_BUTTON}
        >
          Reload
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={SECONDARY_BUTTON}>
          Home
        </a>
      </div>
    </StateNotice>
  );
};

export default ErrorView;
