import type { APIRequestContext } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';
import { apiOf, ORIGIN, unwrap } from '@/e2e/support/api';

const USER = {
  id: 'u1',
  handle: 'secret-handle',
  isGuest: true,
  emailVerified: false,
  tier: 'pro',
};

function answering(status: number, body: string) {
  const fetch = vi.fn(async () => ({
    status: () => status,
    json: async () => JSON.parse(body),
  }));
  return { fetch, api: apiOf({ fetch } as unknown as APIRequestContext) };
}

describe('apiOf', () => {
  it('sends the address of the app, which the server asks for', async () => {
    const { fetch, api } = answering(200, '{"success":true,"data":null}');
    await api.session();
    expect(fetch).toHaveBeenCalledWith('/api/auth/session', {
      method: 'GET',
      headers: { Origin: ORIGIN },
    });
  });

  it('hands a refusal back, for the test to judge', async () => {
    const error = { code: 'unauthorized', message: 'No.', retryAfterMs: null };
    const { api } = answering(401, JSON.stringify({ success: false, error }));
    expect(await api.session()).toEqual({ success: false, error });
  });

  it('names a changed field, and never shows its value', async () => {
    const user = { ...USER, tier: 'secret-tier' };
    const { api } = answering(
      200,
      JSON.stringify({ success: true, data: { user } }),
    );
    const failure = await api.guest().catch((error: Error) => error.message);
    expect(failure).toBe(
      "POST /auth/guest (200) doesn't match the contract: data.user.tier",
    );
  });

  it('says so when the answer is not JSON', async () => {
    const { api } = answering(502, '<html>Bad gateway</html>');
    await expect(api.session()).rejects.toThrow(
      "GET /auth/session (502) doesn't match the contract",
    );
  });
});

describe('unwrap', () => {
  it('fails with the reason the server gave', () => {
    const error = {
      code: 'rate_limited' as const,
      message: 'Slow down.',
      retryAfterMs: 1000,
    };
    expect(() => unwrap({ success: false, error })).toThrow(
      'rate_limited: Slow down.',
    );
  });
});
