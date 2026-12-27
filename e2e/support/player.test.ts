import { describe, expect, it, vi } from 'vitest';
import type { Api } from '@/e2e/support/api';
import { newAccount, removePlayer } from '@/e2e/support/player';
import { signUpRequestSchema } from '@/lib/api/schemas/auth';
import type { ApiErrorCode } from '@/types/api';

const account = newAccount();

const ok = <T>(data: T) => ({ success: true as const, data });
const refused = (code: ApiErrorCode) => ({
  success: false as const,
  error: { code, message: 'No.', retryAfterMs: null },
});
const sessionOf = (isGuest: boolean) => ok({ user: { isGuest } });

function fakeApi(answers: Record<string, unknown>) {
  const deleteAccount = vi.fn(async () => ok(null));
  const api = {
    session: async () => answers.session,
    signIn: async () => answers.signIn,
    deleteAccount,
  };
  return { api: api as unknown as Api, deleteAccount };
}

describe('newAccount', () => {
  it('passes the sign-up rules and is never the same twice', () => {
    expect(signUpRequestSchema.safeParse(account).success).toBe(true);
    expect(newAccount().email).not.toBe(account.email);
  });
});

describe('removePlayer', () => {
  it('deletes a guest without a password, even if sign-up failed', async () => {
    const { api, deleteAccount } = fakeApi({ session: sessionOf(true) });
    await removePlayer({ api, account });
    expect(deleteAccount).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('deletes a signed-in account with its password', async () => {
    const { api, deleteAccount } = fakeApi({ session: sessionOf(false) });
    await removePlayer({ api, account });
    expect(deleteAccount).toHaveBeenCalledExactlyOnceWith(account.password);
  });

  it('signs a signed-out account in first', async () => {
    const { api, deleteAccount } = fakeApi({
      session: ok(null),
      signIn: sessionOf(false),
    });
    await removePlayer({ api, account });
    expect(deleteAccount).toHaveBeenCalledExactlyOnceWith(account.password);
  });

  it('has nothing to do when the test deleted the account', async () => {
    const { api, deleteAccount } = fakeApi({
      session: ok(null),
      signIn: refused('unauthorized'),
    });
    await removePlayer({ api, account });
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('has nothing to do for a visitor who stayed nobody', async () => {
    const { api, deleteAccount } = fakeApi({ session: ok(null) });
    await removePlayer({ api, account: null });
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it.each<ApiErrorCode>(['server_error', 'rate_limited'])(
    'fails when a sign-in ends in %s, as a player may be left',
    async (code) => {
      const { api } = fakeApi({ session: ok(null), signIn: refused(code) });
      await expect(removePlayer({ api, account })).rejects.toThrow(code);
    },
  );
});
