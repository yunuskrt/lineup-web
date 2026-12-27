'use client';

import React, { useRef } from 'react';
import DeleteForm from '@/components/profile/delete-account-dialog/DeleteForm';
import type { DeleteAccountProps } from '@/components/profile/DeleteAccount';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { deleteAccountCopy } from '@/lib/delete-account';

type Props = DeleteAccountProps & {
  isOpen: boolean;
  onDismiss: () => void;
};

const DeleteAccountDialog = ({
  isOpen,
  isGuest,
  isDeleting,
  onDismiss,
  onDelete,
}: Props) => {
  const popupRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const copy = deleteAccountCopy(isGuest);

  // On a short screen the title must stay in view
  function focusKeep(): boolean {
    keepRef.current?.focus({ preventScroll: true });
    return false;
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isDeleting) onDismiss();
      }}
    >
      <AlertDialogContent
        ref={popupRef}
        initialFocus={focusKeep}
        className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto p-4 sm:p-6"
      >
        <AlertDialogTitle>{copy.question}</AlertDialogTitle>
        <AlertDialogDescription
          render={<div />}
          className="flex flex-col gap-3 [&_strong]:text-fg"
        >
          <p>
            This happens at once and can&apos;t be undone. We don&apos;t send an
            email.
          </p>
          <p>
            <strong>Deleted:</strong> {copy.deleted}
          </p>
          <p>
            <strong>Kept:</strong> Your duels, without your name or what you
            typed, so your opponents keep their results.
          </p>
          <p>If you&apos;re in a duel, you forfeit it.</p>
        </AlertDialogDescription>
        {/* Unmounts on close, and the typed password with it */}
        <DeleteForm
          isGuest={isGuest}
          isDeleting={isDeleting}
          keepRef={keepRef}
          onDelete={onDelete}
          onGuestFailure={() => popupRef.current?.focus()}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteAccountDialog;
