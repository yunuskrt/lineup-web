'use client';

import React, { useId } from 'react';
import ProLockCaption from '@/components/pro/ProLockCaption';
import ProLockButton from '@/components/pro/ProLockButton';
import { useProAccess } from '@/hooks/use-pro';
import StartError from '@/components/play/StartError';
import { useStartNavigation } from '@/hooks/use-start-navigation';
import { withQuery } from '@/lib/filters';
import { CREATE_ROOM, withRoom } from '@/lib/room-code';
import { SECONDARY_BUTTON } from '@/styles/classes';

type Props = {
  // Null while the filters load
  filterParams: URLSearchParams | null;
};

const CreateRoom = ({ filterParams }: Props) => {
  const { go, isBusy, error } = useStartNavigation();
  // Hosting is Pro (R10); joining is for anyone
  const hostAccess = useProAccess();
  const lockId = useId();

  function create() {
    if (!filterParams) return;
    void go(withQuery('/play/duel', withRoom(filterParams, CREATE_ROOM)));
  }

  return (
    <div className="flex flex-col items-start gap-3">
      {hostAccess === 'open' ? (
        <button
          type="button"
          onClick={create}
          disabled={!filterParams || isBusy}
          className={SECONDARY_BUTTON}
        >
          {isBusy ? 'Creating…' : 'Create room'}
        </button>
      ) : (
        <ProLockButton
          label="Create room"
          captionId={hostAccess === 'locked' ? lockId : undefined}
        />
      )}
      {hostAccess === 'locked' ? (
        <ProLockCaption
          id={lockId}
          caption="Pro hosts rooms. Anyone can join."
        />
      ) : null}
      <StartError error={error} isBusy={isBusy} />
    </div>
  );
};

export default CreateRoom;
