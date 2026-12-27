'use client';

import React, {
  useId,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';
import { TriangleAlert } from 'lucide-react';
import AuthField, { type AuthFieldConfig } from '@/components/auth/AuthField';
import type { DeleteAccountProps } from '@/components/profile/DeleteAccount';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialogClose,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import {
  deleteAccountCopy,
  deleteFailureOf,
  deletePasswordError,
  type DeleteFailure,
} from '@/lib/delete-account';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '@/styles/classes';

const PASSWORD_FIELD: AuthFieldConfig = {
  name: 'password',
  label: 'Password',
  type: 'password',
  autoComplete: 'current-password',
};

type Props = DeleteAccountProps & {
  keepRef: Ref<HTMLButtonElement>;
  // No field to return to, so the dialog takes focus
  onGuestFailure: () => void;
};

const DeleteForm = ({
  isGuest,
  isDeleting,
  keepRef,
  onDelete,
  onGuestFailure,
}: Props) => {
  const formId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState<DeleteFailure | null>(null);
  const copy = deleteAccountCopy(isGuest);

  function handleChange(value: string) {
    setPassword(value);
    setFailure(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDeleting) return;

    const missing = isGuest ? null : deletePasswordError(password);
    if (missing) {
      setFailure({ place: 'field', message: missing });
      inputRef.current?.focus();
      return;
    }

    setFailure(null);
    try {
      await onDelete(isGuest ? {} : { password });
    } catch (error) {
      const next = deleteFailureOf(error, isGuest);
      setFailure(next);
      if (next.place === 'field') setPassword('');
      if (isGuest) onGuestFailure();
      else inputRef.current?.focus();
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mt-2 flex flex-col gap-4"
    >
      {isGuest ? null : (
        <AuthField
          field={PASSWORD_FIELD}
          formId={formId}
          value={password}
          error={failure?.place === 'field' ? failure.message : undefined}
          isReadOnly={isDeleting}
          inputRef={inputRef}
          onChange={handleChange}
        />
      )}
      {failure?.place === 'form' ? (
        <Alert role="alert">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription>{failure.message}</AlertDescription>
        </Alert>
      ) : null}
      <AlertDialogFooter className="mt-0">
        <AlertDialogClose
          ref={keepRef}
          disabled={isDeleting}
          className={PRIMARY_BUTTON}
        >
          {copy.keepLabel}
        </AlertDialogClose>
        <button
          type="submit"
          disabled={isDeleting}
          className={SECONDARY_BUTTON}
        >
          {isDeleting ? 'Deleting…' : copy.confirmLabel}
        </button>
      </AlertDialogFooter>
    </form>
  );
};

export default DeleteForm;
