import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  deleteAccount,
  ensureSession,
  failureOf,
  SESSION_QUERY_KEY,
} from '@/hooks/use-auth';
import {
  getApiClient,
  setApiClient,
  type ApiClient,
  type AuthApi,
} from '@/lib/api/client';
import { ApiRequestError } from '@/lib/api/unwrap';
import { playerChangedError } from '@/lib/delete-account';
import {
  HISTORY_QUERY_KEY,
  PROFILE_QUERY_KEY,
  SOLO_ALLOWANCE_QUERY_KEY,
} from '@/lib/query-keys';
import { reportError } from '@/lib/observability/reporter';
import { clearOpenRun } from '@/lib/practice';
import type { ApiErrorCode, ApiResult } from '@/types/api';
import type { Session } from '@/types/auth';

vi.mock('@/lib/observability/reporter');
vi.mock('@/lib/practice');

function sessionOf(id: string, isGuest: boolean): Session {
  return {
    user: { id, handle: id, isGuest, emailVerified: false, tier: 'free' },
  };
}

const ACCOUNT = sessionOf('user-1', false);
const GUEST = sessionOf('guest-1', true);

describe('ensureSession', () => {
  let original: ApiClient;
  let queryClient: QueryClient;
  let serverSession: Session | null;
  const getSession = vi.fn(async () => ({
    success: true as const,
    data: serverSession,
  }));
  const continueAsGuest = vi.fn(async () => ({
    success: true as const,
    data: GUEST,
  }));

  beforeEach(() => {
    original = getApiClient();
    setApiClient({
      ...original,
      auth: { ...original.auth, getSession, continueAsGuest },
    });
    queryClient = new QueryClient();
  });

  afterEach(() => {
    setApiClient(original);
    getSession.mockClear();
    continueAsGuest.mockClear();
  });

  it('asks the server even when a session is cached', async () => {
    queryClient.setQueryData(SESSION_QUERY_KEY, null);
    serverSession = ACCOUNT;

    expect(await ensureSession(queryClient)).toEqual(ACCOUNT);
    expect(getSession).toHaveBeenCalledOnce();
  });

  it('returns the server session without creating a guest', async () => {
    queryClient.setQueryData(SESSION_QUERY_KEY, GUEST);
    serverSession = ACCOUNT;

    expect(await ensureSession(queryClient)).toEqual(ACCOUNT);
    expect(continueAsGuest).not.toHaveBeenCalled();
  });

  it('creates a guest only when the server has no session', async () => {
    queryClient.setQueryData(SESSION_QUERY_KEY, ACCOUNT);
    serverSession = null;

    expect(await ensureSession(queryClient)).toEqual(GUEST);
    expect(continueAsGuest).toHaveBeenCalledOnce();
  });
});

describe('clearSession', () => {
  it('signs out and drops the user numbers', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(SESSION_QUERY_KEY, ACCOUNT);
    queryClient.setQueryData([...PROFILE_QUERY_KEY, 'user-1'], { any: 1 });
    queryClient.setQueryData([...HISTORY_QUERY_KEY, 'user-1'], { any: 1 });
    queryClient.setQueryData([...SOLO_ALLOWANCE_QUERY_KEY, 'user-1'], {
      any: 1,
    });

    clearSession(queryClient);

    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBeNull();
    expect(
      queryClient.getQueryData([...PROFILE_QUERY_KEY, 'user-1']),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData([...HISTORY_QUERY_KEY, 'user-1']),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData([...SOLO_ALLOWANCE_QUERY_KEY, 'user-1']),
    ).toBeUndefined();
  });
});

describe('failureOf', () => {
  const unauthorized = new ApiRequestError({
    code: 'unauthorized',
    message: 'Sign in or continue as a guest first.',
    retryAfterMs: null,
  });

  it('reports what the screen only calls an unexpected error', () => {
    const bug = new TypeError('x');
    expect(failureOf(new QueryClient(), bug).code).toBe('server_error');
    expect(reportError).toHaveBeenLastCalledWith('Hidden', bug);
  });

  it('signs out on a 401 and returns its error', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(SESSION_QUERY_KEY, ACCOUNT);

    expect(failureOf(queryClient, unauthorized)).toBe(unauthorized.error);
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBeNull();
  });

  it('keeps the session for any other failure', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(SESSION_QUERY_KEY, ACCOUNT);
    const network = new ApiRequestError({
      code: 'network',
      message: 'Offline.',
      retryAfterMs: null,
    });

    expect(failureOf(queryClient, network).code).toBe('network');
    expect(failureOf(queryClient, new Error('boom')).code).toBe('server_error');
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBe(ACCOUNT);
  });
});

describe('deleteAccount', () => {
  let original: ApiClient;
  let queryClient: QueryClient;
  let serverSession: ApiResult<Session | null>;
  const remove = vi.fn<AuthApi['deleteAccount']>();
  const getSession = vi.fn(async () => serverSession);

  function success<T>(data: T) {
    return { success: true as const, data };
  }

  function failure(code: ApiErrorCode) {
    return {
      success: false as const,
      error: { code, message: 'Refused.', retryAfterMs: null },
    };
  }

  function showing(session: Session) {
    queryClient.setQueryData(SESSION_QUERY_KEY, session);
    serverSession = success(session);
  }

  // The request arrives, then the connection drops
  function loseTheAnswer(after: ApiResult<Session | null>) {
    remove.mockImplementationOnce(async () => {
      serverSession = after;
      return failure('network');
    });
  }

  beforeEach(() => {
    original = getApiClient();
    setApiClient({
      ...original,
      auth: { ...original.auth, deleteAccount: remove, getSession },
    });
    queryClient = new QueryClient();
    showing(ACCOUNT);
    remove.mockReset().mockResolvedValue(success(undefined));
    getSession.mockClear();
    vi.mocked(clearOpenRun).mockClear();
  });

  afterEach(() => {
    setApiClient(original);
  });

  it('sends the request once and says who was deleted', async () => {
    const request = { password: 'a-good-password' };
    expect(await deleteAccount(queryClient, request)).toEqual({
      wasGuest: false,
    });
    expect(remove.mock.calls).toEqual([[request]]);

    showing(GUEST);
    expect(await deleteAccount(queryClient, {})).toEqual({ wasGuest: true });
  });

  it('forgets the player and their unfinished run', async () => {
    queryClient.setQueryData([...PROFILE_QUERY_KEY, 'user-1'], { any: 1 });
    await deleteAccount(queryClient, {});

    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBeNull();
    expect(
      queryClient.getQueryData([...PROFILE_QUERY_KEY, 'user-1']),
    ).toBeUndefined();
    expect(clearOpenRun).toHaveBeenCalledOnce();
  });

  it.each([
    ['a guest', GUEST],
    ['another account', sessionOf('user-2', false)],
    ['the same guest, now an account', sessionOf('user-1', true)],
  ])('deletes nothing once the player is %s', async (_name, server) => {
    serverSession = success(server);
    await expect(deleteAccount(queryClient, {})).rejects.toMatchObject({
      error: playerChangedError(server.user.handle),
    });
    expect(remove).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBe(ACCOUNT);
  });

  it('is signed out, not deleted, when the session is gone', async () => {
    serverSession = success(null);
    await expect(deleteAccount(queryClient, {})).rejects.toMatchObject({
      error: { code: 'unauthorized' },
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('sends nothing when the server is out of reach', async () => {
    serverSession = failure('network');
    await expect(deleteAccount(queryClient, {})).rejects.toMatchObject({
      error: { code: 'network' },
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('counts a lost answer as deleted when no session is left', async () => {
    loseTheAnswer(success(null));
    expect(await deleteAccount(queryClient, {})).toEqual({ wasGuest: false });
    expect(remove).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBeNull();
  });

  it('fails when the session is still there, or unknown', async () => {
    for (const after of [success(ACCOUNT), failure('network')]) {
      showing(ACCOUNT);
      loseTheAnswer(after);
      await expect(deleteAccount(queryClient, {})).rejects.toMatchObject({
        error: { code: 'network' },
      });
      expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toBe(ACCOUNT);
    }
  });

  it.each(['invalid_input', 'unauthorized', 'rate_limited'] as const)(
    'passes on %s and keeps the run',
    async (code) => {
      remove.mockResolvedValueOnce(failure(code));
      getSession.mockResolvedValueOnce(success(ACCOUNT));
      serverSession = success(null);
      await expect(deleteAccount(queryClient, {})).rejects.toMatchObject({
        error: { code },
      });
      expect(getSession).toHaveBeenCalledOnce();
      expect(clearOpenRun).not.toHaveBeenCalled();
    },
  );
});
