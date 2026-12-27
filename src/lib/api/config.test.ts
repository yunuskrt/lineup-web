import { afterEach, describe, expect, it, vi } from 'vitest';
import { assertDeployEnv, resolveApiUrl } from '@/lib/api/config';

describe('resolveApiUrl', () => {
  it('accepts an http(s) origin', () => {
    expect(resolveApiUrl('http://localhost:8080', false)).toBe(
      'http://localhost:8080',
    );
    expect(resolveApiUrl('https://api.lineup.gg', true)).toBe(
      'https://api.lineup.gg',
    );
  });

  it('names the variable when it is missing', () => {
    expect(() => resolveApiUrl(undefined, false)).toThrow(
      'NEXT_PUBLIC_API_URL is missing',
    );
    expect(() => resolveApiUrl('', false)).toThrow('is missing');
  });

  it.each([
    'http://localhost:8080/',
    'http://localhost:8080/api',
    'http://localhost:8080?x=1',
  ])('refuses %s, which is not an origin', (raw) => {
    expect(() => resolveApiUrl(raw, false)).toThrow('must be an origin');
  });

  it.each(['localhost:8080', 'ftp://localhost:8080', 'not a url'])(
    'refuses %s, which is not http(s)',
    (raw) => {
      expect(() => resolveApiUrl(raw, false)).toThrow('must be an http(s) URL');
    },
  );

  it('refuses http in production only', () => {
    expect(() => resolveApiUrl('http://api.lineup.gg', true)).toThrow(
      'must use https in production',
    );
    expect(resolveApiUrl('http://api.lineup.gg', false)).toBe(
      'http://api.lineup.gg',
    );
  });

  it.each([
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://[::1]:8080',
  ])('allows a loopback %s in a production build', (raw) => {
    expect(resolveApiUrl(raw, true)).toBe(raw);
  });

  it('does not mistake a lookalike host for loopback', () => {
    expect(() => resolveApiUrl('http://localhost.evil.example', true)).toThrow(
      'must use https in production',
    );
  });
});

describe('API_MODE', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('defaults to mock and needs no URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MODE', '');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    const { API_MODE } = await import('@/lib/api/config');
    expect(API_MODE).toBe('mock');
  });

  it('reads real', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MODE', 'real');
    const { API_MODE } = await import('@/lib/api/config');
    expect(API_MODE).toBe('real');
  });
});

describe('MOCK_TIER', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('defaults to free', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_TIER', '');
    const { MOCK_TIER } = await import('@/lib/api/config');
    expect(MOCK_TIER).toBe('free');
  });

  it('reads pro', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_TIER', 'pro');
    const { MOCK_TIER } = await import('@/lib/api/config');
    expect(MOCK_TIER).toBe('pro');
  });

  it('treats anything else as free', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_TIER', 'Pro');
    const { MOCK_TIER } = await import('@/lib/api/config');
    expect(MOCK_TIER).toBe('free');
  });
});

describe('MOCK_PRO_ENABLED', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('defaults to on, the split the backend develops with', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_PRO_ENABLED', '');
    const { MOCK_PRO_ENABLED } = await import('@/lib/api/config');
    expect(MOCK_PRO_ENABLED).toBe(true);
  });

  it('turns off only on false', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_PRO_ENABLED', 'false');
    const { MOCK_PRO_ENABLED } = await import('@/lib/api/config');
    expect(MOCK_PRO_ENABLED).toBe(false);
  });

  it('stays on for any other value', async () => {
    vi.stubEnv('NEXT_PUBLIC_MOCK_PRO_ENABLED', 'true');
    const { MOCK_PRO_ENABLED } = await import('@/lib/api/config');
    expect(MOCK_PRO_ENABLED).toBe(true);
  });
});

const GOOD_DEPLOY = {
  VERCEL: '1',
  NEXT_PUBLIC_API_MODE: 'real',
  NEXT_PUBLIC_API_URL: 'https://api.example.com',
  PROXY_SECRET: 's'.repeat(32),
};

describe('assertDeployEnv', () => {
  it('accepts a complete deploy', () => {
    expect(() => assertDeployEnv(GOOD_DEPLOY)).not.toThrow();
  });

  it.each([
    ['NEXT_PUBLIC_API_MODE', undefined],
    ['NEXT_PUBLIC_API_MODE', 'mock'],
    ['NEXT_PUBLIC_API_MODE', 'Real'],
    ['NEXT_PUBLIC_API_URL', undefined],
    ['NEXT_PUBLIC_API_URL', 'https://api.example.com/'],
    ['NEXT_PUBLIC_API_URL', 'http://api.example.com'],
    ['NEXT_PUBLIC_API_URL', 'http://localhost:8080'],
    ['PROXY_SECRET', undefined],
    ['PROXY_SECRET', ''],
    ['PROXY_SECRET', 's'.repeat(31)],
  ])('stops the build when %s is %s', (name, value) => {
    expect(() => assertDeployEnv({ ...GOOD_DEPLOY, [name]: value })).toThrow(
      name,
    );
  });

  it('never puts the secret in the error', () => {
    const PROXY_SECRET = 'too-short-secret-x9';
    let message = '';
    try {
      assertDeployEnv({ ...GOOD_DEPLOY, PROXY_SECRET });
    } catch (error) {
      message = String(error);
    }
    expect(message).toContain('PROXY_SECRET');
    expect(message).not.toContain(PROXY_SECRET);
  });

  it('needs no Sentry settings', () => {
    expect(() =>
      assertDeployEnv({ ...GOOD_DEPLOY, NEXT_PUBLIC_SENTRY_DSN: '' }),
    ).not.toThrow();
  });

  it.each(['staging', 'production'])(
    'accepts Sentry on %s',
    (NEXT_PUBLIC_SENTRY_ENVIRONMENT) => {
      expect(() =>
        assertDeployEnv({
          ...GOOD_DEPLOY,
          NEXT_PUBLIC_SENTRY_DSN: 'https://abc123@o1.sentry.example/42',
          NEXT_PUBLIC_SENTRY_ENVIRONMENT,
        }),
      ).not.toThrow();
    },
  );

  it.each([
    'abc123@o1.sentry.example/42',
    'http://abc123@o1.sentry.example/42',
    'https://o1.sentry.example/42',
    'https://abc123@o1.sentry.example/',
  ])('stops the build on the DSN %s, without printing it', (dsn) => {
    const env = {
      ...GOOD_DEPLOY,
      NEXT_PUBLIC_SENTRY_DSN: dsn,
      NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'staging',
    };
    expect(() => assertDeployEnv(env)).toThrow(
      /^NEXT_PUBLIC_SENTRY_DSN must be a Sentry https address\.$/,
    );
  });

  it.each([undefined, '', 'Staging', 'preview'])(
    'stops the build on the Sentry environment %s',
    (NEXT_PUBLIC_SENTRY_ENVIRONMENT) => {
      expect(() =>
        assertDeployEnv({
          ...GOOD_DEPLOY,
          NEXT_PUBLIC_SENTRY_DSN: 'https://abc123@o1.sentry.example/42',
          NEXT_PUBLIC_SENTRY_ENVIRONMENT,
        }),
      ).toThrow('NEXT_PUBLIC_SENTRY_ENVIRONMENT');
    },
  );

  it('leaves a local build alone, mock included', () => {
    expect(() => assertDeployEnv({})).not.toThrow();
    expect(() =>
      assertDeployEnv({ NEXT_PUBLIC_API_MODE: 'mock' }),
    ).not.toThrow();
  });
});
