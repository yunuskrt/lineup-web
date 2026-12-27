import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isSwitchOffIn } from '@/lib/api/pro-switch';

describe('isSwitchOffIn', () => {
  it('is off only when the server says so', () => {
    expect(isSwitchOffIn({ success: true, data: { proEnabled: false } })).toBe(
      true,
    );
    expect(isSwitchOffIn({ success: true, data: { proEnabled: true } })).toBe(
      false,
    );
  });

  it('never reads an error or a bad body as off', () => {
    const error = {
      success: false,
      error: { code: 'server_error', message: 'Down.', retryAfterMs: null },
    };
    expect(isSwitchOffIn(error)).toBe(false);
    expect(isSwitchOffIn({ proEnabled: false })).toBe(false);
    expect(isSwitchOffIn(null)).toBe(false);
  });
});

describe('isProSwitchOff', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_API_MODE', 'real');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  async function read() {
    const { isProSwitchOff } = await import('@/lib/api/pro-switch');
    return isProSwitchOff();
  }

  // On the server there is no site for `/api` to be on
  it('asks the backend itself, for JSON only', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('{"success":true,"data":{"proEnabled":false}}'),
    );
    expect(await read()).toBe(true);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.example.com/config');
    expect(init?.headers).toEqual({ accept: 'application/json' });
  });

  it('keeps the split on when the server is waking or down', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 503 }));
    expect(await read()).toBe(false);
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    expect(await read()).toBe(false);
  });
});
