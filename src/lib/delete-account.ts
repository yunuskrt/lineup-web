import { MAX_PASSWORD_LENGTH } from '@/lib/api/schemas/auth';
import { apiErrorOf } from '@/lib/api/unwrap';
import { AUTH_FIELD_MESSAGES, authErrorMessageOf } from '@/lib/auth';
import type { ApiError } from '@/types/api';

export type DeleteAccountCopy = {
  title: string;
  detail: string;
  question: string;
  deleted: string;
  keepLabel: string;
  confirmLabel: string;
  deletedTitle: string;
};

const ACCOUNT_COPY: DeleteAccountCopy = {
  title: 'Delete account',
  detail: 'Deletes your account and your games for good.',
  question: 'Delete your account?',
  deleted:
    'Your email, name and password, your sign-ins on every device, your stats and your solo games.',
  keepLabel: 'Keep account',
  confirmLabel: 'Delete account',
  deletedTitle: 'Your account is deleted.',
};

const GUEST_COPY: DeleteAccountCopy = {
  title: 'Delete guest profile',
  detail: 'Deletes your guest profile and your games for good.',
  question: 'Delete your guest profile?',
  deleted: 'Your guest name, your sign-in, your stats and your solo games.',
  keepLabel: 'Keep profile',
  confirmLabel: 'Delete profile',
  deletedTitle: 'Your guest profile is deleted.',
};

export function deleteAccountCopy(isGuest: boolean): DeleteAccountCopy {
  return isGuest ? GUEST_COPY : ACCOUNT_COPY;
}

// The server's own words for a request without a session
export const SIGNED_OUT_ERROR: ApiError = {
  code: 'unauthorized',
  message: 'Sign in or continue as a guest first.',
  retryAfterMs: null,
};

export function playerChangedError(handle: string): ApiError {
  return {
    code: 'forbidden',
    message: `You're playing as ${handle} now, so nothing was deleted.`,
    retryAfterMs: null,
  };
}

export const PASSWORD_MISSING = 'Enter your password.';

// No minimum: a short one is just incorrect
export function deletePasswordError(password: string): string | null {
  if (password === '') return PASSWORD_MISSING;
  return password.length > MAX_PASSWORD_LENGTH
    ? AUTH_FIELD_MESSAGES.passwordLong
    : null;
}

export type DeleteFailure = { place: 'field' | 'form'; message: string };

// A guest has no field, so nothing can sit under it
export function deleteFailureOf(
  error: unknown,
  isGuest: boolean,
): DeleteFailure {
  const isPassword = !isGuest && apiErrorOf(error).code === 'invalid_input';
  return {
    place: isPassword ? 'field' : 'form',
    message: authErrorMessageOf(error),
  };
}
