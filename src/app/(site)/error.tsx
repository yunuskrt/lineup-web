'use client';

import React from 'react';
import ErrorView from '@/components/shell/ErrorView';
import { SITE_CONTAINER } from '@/styles/classes';

type Props = { error: Error };

const SiteError = ({ error }: Props) => {
  return (
    <main className={`${SITE_CONTAINER} flex flex-1 flex-col py-12`}>
      <ErrorView error={error} />
    </main>
  );
};

export default SiteError;
