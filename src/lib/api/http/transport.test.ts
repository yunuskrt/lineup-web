import { z } from 'zod';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BAD_RESPONSE_ERROR,
  createTransport,
  NETWORK_ERROR,
  RUN_TIMEOUT_MS,
  WAKE_TIMEOUT_MS,
  WAKING_ERROR,
} from '@/lib/api/http/transport';
import { isSlow, SLOW_AFTER_MS } from '@/lib/api/slow-requests';
import { reportContract } from '@/lib/observability/reporter';

vi.mock('@/lib/observability/reporter');

const BASE_URL = 'http://localhost:8080';
const dataSchema = z.object({ name: z.string() });

const fetchMock = vi.fn<typeof fetch>();

function respondWith(body: string, status = 200) {
  fetchMock.mockResolvedValueOnce(new Response(body, { status }));
}

function lastCall(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: String(url), init: init ?? {} };
}

describe('createTransport', () => {
  const request = createTransport(BASE_URL);

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('sends credentials, and no body or headers without one', async () => {
    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('GET', '/profile', dataSchema);

    const { url, init } = lastCall();
    expect(url).toBe('http://localhost:8080/profile');
    expect(init.method).toBe('GET');
    expect(init.credentials).toBe('include');
    expect(init.cache).toBe('no-store');
    expect(init.headers).toBeUndefined();
    expect(init.body).toBeUndefined();
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  // The browser keeps it and asks again by ETag
  it('revalidates a request that asks for no-cache', async () => {
    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('GET', '/catalog/players', dataSchema, { cache: 'no-cache' });
    expect(lastCall().init.cache).toBe('no-cache');
  });

  it('sends a JSON body with its content type', async () => {
    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('POST', '/auth/sign-in', dataSchema, {
      body: { email: 'a@b.co' },
    });

    const { init } = lastCall();
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(init.body).toBe('{"email":"a@b.co"}');
  });

  it('keeps a base that is a path on this site', async () => {
    const requestHere = createTransport('/api');
    respondWith('{"success":true,"data":{"name":"a"}}');
    await requestHere('GET', '/profile', dataSchema);
    expect(lastCall().url).toBe('/api/profile');

    respondWith('{"success":true,"data":{"name":"a"}}');
    await requestHere('GET', '/catalog/matches', dataSchema, {
      query: { q: 'inter & milan', club: null },
    });
    expect(lastCall().url).toBe('/api/catalog/matches?q=inter+%26+milan');
  });

  it('skips null and undefined query values', async () => {
    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('GET', '/profile/history', dataSchema, {
      query: { cursor: null, limit: 20, other: undefined },
    });

    expect(lastCall().url).toBe(
      'http://localhost:8080/profile/history?limit=20',
    );
  });

  it('returns the parsed data on success', async () => {
    respondWith('{"success":true,"data":{"name":"a","extra":1}}');
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: true, data: { name: 'a' } });
  });

  it('accepts null data for an empty result', async () => {
    respondWith('{"success":true,"data":null}');
    const result = await request('POST', '/auth/sign-out', z.null());
    expect(result).toEqual({ success: true, data: null });
  });

  it('passes a failure envelope through, whatever the status', async () => {
    const error = {
      code: 'rate_limited',
      message: 'Slow down.',
      retryAfterMs: 1_500,
    };
    respondWith(JSON.stringify({ success: false, error }), 429);
    const result = await request('POST', '/x', dataSchema);
    expect(result).toEqual({ success: false, error });
  });

  it('keeps emptyBecause on an empty pool', async () => {
    const error = {
      code: 'empty_pool',
      message: 'No matches.',
      retryAfterMs: null,
      emptyBecause: 'club',
    };
    respondWith(JSON.stringify({ success: false, error }), 422);
    const result = await request('POST', '/solo/sessions', dataSchema);
    expect(result).toEqual({ success: false, error });
  });

  it('returns network when fetch rejects', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error: NETWORK_ERROR });
  });

  it('returns network on a timeout', async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException('The operation timed out.', 'TimeoutError'),
    );
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error: NETWORK_ERROR });
  });

  it('returns network when the body cannot be read', async () => {
    const response = new Response('{}');
    vi.spyOn(response, 'text').mockRejectedValueOnce(new Error('aborted'));
    fetchMock.mockResolvedValueOnce(response);
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error: NETWORK_ERROR });
  });

  it('returns server_error for a body that is not JSON', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    respondWith('<html>Oops</html>', 500);
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error: BAD_RESPONSE_ERROR });
  });

  it.each([502, 503, 504])(
    'says the server is waking on %i',
    async (status) => {
      respondWith('<html>Loading</html>', status);
      const result = await request('GET', '/x', dataSchema);
      expect(result).toEqual({ success: false, error: WAKING_ERROR });
    },
  );

  it("keeps the server's own error on a 503", async () => {
    const error = {
      code: 'server_error',
      message: 'Busy.',
      retryAfterMs: null,
    };
    respondWith(JSON.stringify({ success: false, error }), 503);
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error });
  });

  it('waits a minute, or 10 seconds in a run', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('GET', '/x', dataSchema);
    expect(timeout).toHaveBeenLastCalledWith(WAKE_TIMEOUT_MS);

    respondWith('{"success":true,"data":{"name":"a"}}');
    await request('POST', '/x', dataSchema, { isInRun: true });
    expect(timeout).toHaveBeenLastCalledWith(RUN_TIMEOUT_MS);
  });

  it.each([
    ['is slow', false, true],
    ['is never slow in a run', true, false],
  ])('%s after 4 seconds', async (_, isInRun, expected) => {
    vi.useFakeTimers();
    const answer = Promise.withResolvers<Response>();
    fetchMock.mockReturnValueOnce(answer.promise);
    const result = request('GET', '/x', dataSchema, { isInRun });
    await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    expect(isSlow()).toBe(expected);

    answer.resolve(new Response('{"success":true,"data":{"name":"a"}}'));
    await result;
    expect(isSlow()).toBe(false);
  });

  it('returns server_error and logs paths only on drift', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    respondWith('{"success":true,"data":{"name":42,"secret":"Xavi"}}');
    const result = await request('GET', '/profile', dataSchema);

    expect(result).toEqual({ success: false, error: BAD_RESPONSE_ERROR });
    expect(log).toHaveBeenCalledWith('[api] GET /profile: bad response', [
      'data.name',
    ]);
    expect(JSON.stringify(log.mock.calls)).not.toContain('Xavi');
  });

  it('treats a failure envelope with a bad error as drift', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    respondWith('{"success":false,"error":{"code":"teapot"}}', 418);
    const result = await request('GET', '/x', dataSchema);
    expect(result).toEqual({ success: false, error: BAD_RESPONSE_ERROR });
  });

  it('reports a bad answer in production, by field and status', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.mocked(reportContract).mockClear();
    respondWith('{"success":true,"data":{"name":42,"secret":"Xavi"}}');
    await request('GET', '/things/:id', dataSchema, { params: { id: 'a/1' } });
    respondWith('<html>Xavi</html>', 500);
    await request('GET', '/x', dataSchema);
    expect(vi.mocked(reportContract).mock.calls).toEqual([
      ['GET /things/:id', ['data.name']],
      ['GET /x', ['not JSON (500)']],
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE_URL}/things/a%2F1`);
    vi.unstubAllEnvs();
  });

  it('reports no answer the player was meant to get', async () => {
    vi.mocked(reportContract).mockClear();
    const error = { code: 'rate_limited', message: 'x', retryAfterMs: 5 };
    respondWith(JSON.stringify({ success: false, error }), 429);
    respondWith('<html>waking</html>', 503);
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    for (let i = 0; i < 3; i += 1) await request('GET', '/x', dataSchema);
    expect(reportContract).not.toHaveBeenCalled();
  });

  it('logs nothing in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    respondWith('not json');
    await request('GET', '/x', dataSchema);
    expect(log).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});
