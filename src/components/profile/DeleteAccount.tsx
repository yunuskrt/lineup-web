'use client';

import React, { useId, useState } from 'react';
import DeleteAccountDialog from '@/components/profile/DeleteAccountDialog';
import { deleteAccountCopy } from '@/lib/delete-account';
import { SECONDARY_BUTTON, TYPE_SECTION } from '@/styles/classes';
import type { DeleteAccountRequest } from '@/types/auth';

export type DeleteAccountProps = {
  isGuest: boolean;
  isDeleting: boolean;
  onDelete: (request: DeleteAccountRequest) => Promise<unknown>;
};

type Props = DeleteAccountProps & { onDismiss: () => void };

const DeleteAccount = ({ isGuest, isDeleting, onDelete, onDismiss }: Props) => {
  const headingId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const copy = deleteAccountCopy(isGuest);

  function dismiss() {
    setIsOpen(false);
    onDismiss();
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col items-start gap-4"
    >
      <h2 id={headingId} className={TYPE_SECTION}>
        {copy.title}
      </h2>
      <p className="text-14 text-fg-muted">{copy.detail}</p>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={SECONDARY_BUTTON}
      >
        {copy.title}
      </button>
      <DeleteAccountDialog
        isOpen={isOpen}
        isGuest={isGuest}
        isDeleting={isDeleting}
        onDismiss={dismiss}
        onDelete={onDelete}
      />
    </section>
  );
};

export default DeleteAccount;
