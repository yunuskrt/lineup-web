import { describe, expect, it } from 'vitest';
import {
  deleteAccountRequestSchema,
  MAX_PASSWORD_LENGTH,
} from '@/lib/api/schemas/auth';
import { ApiRequestError } from '@/lib/api/unwrap';
import { AUTH_ERROR_MESSAGES, AUTH_FIELD_MESSAGES } from '@/lib/auth';
import {
  deleteAccountCopy,
  deleteFailureOf,
  deletePasswordError,
  PASSWORD_MISSING,
  playerChangedError,
} from '@/lib/delete-account';
import type { ApiErrorCode } from '@/types/api';

function refusal(code: ApiErrorCode, retryAfterMs: number | null = null) {
  return new ApiRequestError({
    code,
    message: 'That password is incorrect.',
    retryAfterMs,
  });
}

describe('deleteAccountCopy', () => {
  it('never tells a guest about an email or a password', () => {
    const copy = Object.values(deleteAccountCopy(true)).join(' ');
    expect(copy).not.toMatch(/email|password|account/i);
  });

  it('names everything an account loses', () => {
    const { deleted } = deleteAccountCopy(false);
    for (const part of ['email', 'name', 'password', 'stats', 'solo games']) {
      expect(deleted).toContain(part);
    }
  });
});

describe('deletePasswordError', () => {
  it('asks for a password before sending', () => {
    expect(deletePasswordError('')).toBe(PASSWORD_MISSING);
  });

  it('leaves a short one to the server', () => {
    expect(deletePasswordError('a')).toBeNull();
    expect(deletePasswordError(' ')).toBeNull();
  });

  it('stops at the longest the server reads', () => {
    expect(deletePasswordError('a'.repeat(MAX_PASSWORD_LENGTH))).toBeNull();
    expect(deletePasswordError('a'.repeat(MAX_PASSWORD_LENGTH + 1))).toBe(
      AUTH_FIELD_MESSAGES.passwordLong,
    );
  });
});

describe('deleteAccountRequestSchema', () => {
  it('takes every password the form lets through', () => {
    for (const password of ['a', ' ', 'a'.repeat(MAX_PASSWORD_LENGTH)]) {
      expect(deletePasswordError(password)).toBeNull();
      expect(deleteAccountRequestSchema.parse({ password })).toEqual({
        password,
      });
    }
  });

  it('takes a guest, who has none', () => {
    expect(deleteAccountRequestSchema.parse({})).toEqual({});
  });
});

describe('deleteFailureOf', () => {
  it.each([true, false])('names the player now signed in (guest: %s)', (g) => {
    const error = new ApiRequestError(playerChangedError('keeper'));
    expect(deleteFailureOf(error, g)).toEqual({
      place: 'form',
      message: "You're playing as keeper now, so nothing was deleted.",
    });
  });

  it('puts a wrong password under the field', () => {
    expect(deleteFailureOf(refusal('invalid_input'), false)).toEqual({
      place: 'field',
      message: 'That password is incorrect.',
    });
  });

  it('has no field for a guest', () => {
    expect(deleteFailureOf(refusal('invalid_input'), true).place).toBe('form');
  });

  it('says how long to wait after too many tries', () => {
    expect(deleteFailureOf(refusal('rate_limited', 873_000), false)).toEqual({
      place: 'form',
      message: 'Too many attempts. Try again in 15 minutes.',
    });
  });

  it.each([
    [refusal('network'), AUTH_ERROR_MESSAGES.network],
    [new TypeError('x'), AUTH_ERROR_MESSAGES.serverError],
  ])('shows any other failure above the buttons', (error, message) => {
    expect(deleteFailureOf(error, false)).toEqual({ place: 'form', message });
  });
});
