import {
  getRewrittenUrl,
  isRewrite,
  unstable_doesMiddlewareMatch,
} from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '@/proxy';

const SECRET = 's'.repeat(32);

describe('proxy matcher', () => {
  it.each([
    ['/api/auth/session', true],
    ['/api', true],
    ['/', false],
    ['/play/duel', false],
    ['/apix', false],
  ])('%s -> %s', (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(
      expected,
    );
  });
});

describe('proxy', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_API_MODE', 'real');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
    vi.stubEnv('PROXY_SECRET', SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  async function send(path: string, headers: Record<string, string> = {}) {
    const { proxy } = await import('@/proxy');
    return proxy(
      new NextRequest(`https://web.example.com${path}`, { headers }),
    );
  }

  it('passes a call to the backend', async () => {
    const response = await send('/api/catalog/matches?q=milan&limit=20');
    expect(isRewrite(response)).toBe(true);
    expect(getRewrittenUrl(response)).toBe(
      'https://api.example.com/catalog/matches?q=milan&limit=20',
    );
  });

  // Next carries the new request headers under this prefix
  it('sends our secret and the real address, not the faked ones', async () => {
    const { headers } = await send('/api/auth/guest', {
      'x-origin-secret': 'guess',
      'x-forwarded-for': '1.2.3.4',
      'x-real-ip': '203.0.113.7',
    });
    expect(headers.get('x-middleware-request-x-origin-secret')).toBe(SECRET);
    expect(headers.get('x-middleware-request-x-forwarded-for')).toBe(
      '203.0.113.7',
    );
  });

  it('drops a faked secret when there is none to send', async () => {
    vi.stubEnv('PROXY_SECRET', undefined);
    const { headers } = await send('/api/x', { 'x-origin-secret': 'guess' });
    // Next removes every header missing from this list
    expect(
      headers.get('x-middleware-override-headers')?.split(','),
    ).not.toContain('x-origin-secret');
  });

  it('answers 404 in mock mode, with no address needed', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_MODE', 'mock');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    const response = await send('/api/auth/session');
    expect(response.status).toBe(404);
    expect(isRewrite(response)).toBe(false);
  });
});
