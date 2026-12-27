'use client';

import React, { useSyncExternalStore } from 'react';
import { Moon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { isSlow, subscribeSlow } from '@/lib/api/slow-requests';

type Props = {
  // Dev previews hold it open
  isShown?: boolean;
};

const serverIsSlow = () => false;

// Over the page, so nothing moves; clicks pass through
const WakeNotice = ({ isShown }: Props) => {
  const isWaiting = useSyncExternalStore(subscribeSlow, isSlow, serverIsSlow);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 top-20 z-40 mx-auto max-w-sm"
    >
      {(isShown ?? isWaiting) ? (
        <Alert tone="neutral">
          <Moon aria-hidden />
          <AlertDescription>
            Waking the server. The first visit can take up to a minute.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};

export default WakeNotice;
